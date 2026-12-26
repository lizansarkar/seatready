import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  handleApiError,
  jsonError,
  parseJsonBody,
  requireSession,
} from "@/lib/api-utils";
import { TIMER_GRACE_MS } from "@/lib/scoring";
import { saveAnswersSchema } from "@/lib/validations/exam";
import type { SaveAnswersResponse } from "@/types/seatready";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const session = await requireSession();
    const { attemptId } = await context.params;
    const data = await parseJsonBody(req, saveAnswersSchema);

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      select: {
        id: true,
        userId: true,
        examId: true,
        status: true,
        expiresAt: true,
        pausedAt: true,
      },
    });

    if (!attempt) {
      return jsonError(404, "Attempt not found", "NOT_FOUND");
    }

    if (attempt.userId !== session.user.id) {
      return jsonError(
        403,
        "You do not have permission to modify this attempt",
        "FORBIDDEN"
      );
    }

    if (attempt.status !== "IN_PROGRESS") {
      return jsonError(
        409,
        "Attempt has already been submitted",
        "ALREADY_SUBMITTED"
      );
    }

    if (attempt.pausedAt) {
      return jsonError(
        409,
        "Exam is currently paused. Resume to save answers.",
        "ATTEMPT_PAUSED"
      );
    }

    const nowMs = Date.now();
    if (nowMs > attempt.expiresAt.getTime() + TIMER_GRACE_MS) {
      return jsonError(409, "Exam time expired", "TIME_EXPIRED");
    }

    // Deduplicate items by questionId (latest value in payload wins)
    const dedupedMap = new Map<
      string,
      {
        questionId: string;
        selectedOption: "A" | "B" | "C" | "D" | null;
        isFlagged?: boolean;
      }
    >();
    for (const item of data.answers) {
      dedupedMap.set(item.questionId, item);
    }
    const items = Array.from(dedupedMap.values());
    const questionIds = items.map((i) => i.questionId);

    const validExamQuestions = await prisma.examQuestion.findMany({
      where: {
        examId: attempt.examId,
        questionId: { in: questionIds },
      },
      select: { questionId: true },
    });

    const validSet = new Set(validExamQuestions.map((eq) => eq.questionId));
    const invalidIds = questionIds.filter((id) => !validSet.has(id));
    if (invalidIds.length > 0) {
      return jsonError(
        400,
        "One or more questions do not belong to this exam",
        "INVALID_QUESTION"
      );
    }

    await prisma.$transaction(
      items.map((item) =>
        prisma.attemptAnswer.upsert({
          where: {
            attemptId_questionId: {
              attemptId: attempt.id,
              questionId: item.questionId,
            },
          },
          create: {
            attemptId: attempt.id,
            questionId: item.questionId,
            selectedOption: item.selectedOption,
            isFlagged: item.isFlagged ?? false,
          },
          update: {
            selectedOption: item.selectedOption,
            ...(item.isFlagged !== undefined
              ? { isFlagged: item.isFlagged }
              : {}),
          },
        })
      )
    );

    const response: SaveAnswersResponse = {
      attemptId: attempt.id,
      savedCount: items.length,
      serverNow: new Date().toISOString(),
      expiresAt: attempt.expiresAt.toISOString(),
    };

    return NextResponse.json(response);
  } catch (err) {
    return handleApiError(err);
  }
}
