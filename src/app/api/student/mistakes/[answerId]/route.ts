import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  handleApiError,
  jsonError,
  parseJsonBody,
  requireSession,
} from "@/lib/api-utils";
import { toggleMistakeSchema } from "@/lib/validations/exam";
import type { ToggleMistakeMasteredResponse } from "@/types/seatready";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ answerId: string }> }
) {
  try {
    const session = await requireSession();
    const { answerId } = await context.params;
    const data = await parseJsonBody(req, toggleMistakeSchema);

    const existing = await prisma.attemptAnswer.findUnique({
      where: { id: answerId },
      select: {
        id: true,
        isCorrect: true,
        attempt: {
          select: {
            userId: true,
            status: true,
          },
        },
      },
    });

    if (!existing) {
      return jsonError(404, "Mistake entry not found", "NOT_FOUND");
    }

    if (existing.attempt.userId !== session.user.id) {
      return jsonError(
        403,
        "You do not have permission to update this mistake entry",
        "FORBIDDEN"
      );
    }

    if (existing.attempt.status === "IN_PROGRESS") {
      return jsonError(
        409,
        "Cannot update mastery for an in-progress attempt",
        "ATTEMPT_IN_PROGRESS"
      );
    }

    if (existing.isCorrect !== false) {
      return jsonError(
        400,
        "Only wrong answers can be tracked in the mistake logbook",
        "NOT_A_MISTAKE"
      );
    }

    const updated = await prisma.attemptAnswer.update({
      where: { id: answerId },
      data: { isMastered: data.isMastered },
      select: {
        id: true,
        isMastered: true,
      },
    });

    const response: ToggleMistakeMasteredResponse = {
      answerId: updated.id,
      isMastered: updated.isMastered,
    };

    return NextResponse.json(response);
  } catch (err) {
    return handleApiError(err);
  }
}
