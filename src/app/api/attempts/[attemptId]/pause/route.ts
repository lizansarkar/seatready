import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import {
  ApiHttpError,
  handleApiError,
  parseJsonBody,
  requireSession,
} from "@/lib/api-utils";
import { TIMER_GRACE_MS } from "@/lib/scoring";

const pauseSchema = z.object({
  action: z.enum(["pause", "resume"]),
});

/**
 * Server-authoritative Pause / Resume endpoint.
 * - "pause" freezes the attempt clock by setting `pausedAt = now`.
 * - "resume" extends `expiresAt` by the exact elapsed pause duration and clears `pausedAt`.
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const session = await requireSession();
    const { attemptId } = await context.params;
    const { action } = await parseJsonBody(req, pauseSchema);

    const result = await prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM attempts WHERE id = ${attemptId} FOR UPDATE
      `;
      if (locked.length === 0) {
        throw new ApiHttpError(404, "Attempt not found", "NOT_FOUND");
      }

      const attempt = await tx.attempt.findUnique({
        where: { id: attemptId },
        select: {
          id: true,
          userId: true,
          status: true,
          expiresAt: true,
          pausedAt: true,
        },
      });

      if (!attempt) {
        throw new ApiHttpError(404, "Attempt not found", "NOT_FOUND");
      }
      if (attempt.userId !== session.user.id) {
        throw new ApiHttpError(403, "Forbidden", "FORBIDDEN");
      }
      if (attempt.status !== "IN_PROGRESS") {
        throw new ApiHttpError(409, "Attempt already submitted", "ALREADY_SUBMITTED");
      }

      const now = new Date();

      if (action === "pause") {
        if (attempt.pausedAt) {
          return {
            isPaused: true,
            pausedAt: attempt.pausedAt.toISOString(),
            expiresAt: attempt.expiresAt.toISOString(),
            serverNow: now.toISOString(),
          };
        }
        if (now.getTime() > attempt.expiresAt.getTime() + TIMER_GRACE_MS) {
          throw new ApiHttpError(409, "Exam time expired", "TIME_EXPIRED");
        }

        const updated = await tx.attempt.update({
          where: { id: attempt.id },
          data: { pausedAt: now },
          select: { pausedAt: true, expiresAt: true },
        });
        return {
          isPaused: true,
          pausedAt: updated.pausedAt?.toISOString() ?? now.toISOString(),
          expiresAt: updated.expiresAt.toISOString(),
          serverNow: now.toISOString(),
        };
      }

      // action === "resume"
      if (!attempt.pausedAt) {
        return {
          isPaused: false,
          pausedAt: null,
          expiresAt: attempt.expiresAt.toISOString(),
          serverNow: now.toISOString(),
        };
      }

      const pausedMs = Math.max(0, now.getTime() - attempt.pausedAt.getTime());
      const newExpiresAt = new Date(attempt.expiresAt.getTime() + pausedMs);

      const updated = await tx.attempt.update({
        where: { id: attempt.id },
        data: {
          pausedAt: null,
          expiresAt: newExpiresAt,
        },
        select: { pausedAt: true, expiresAt: true },
      });

      return {
        isPaused: false,
        pausedAt: null,
        expiresAt: updated.expiresAt.toISOString(),
        serverNow: now.toISOString(),
      };
    });

    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
