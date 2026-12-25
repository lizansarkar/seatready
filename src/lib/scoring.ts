import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { ApiHttpError, decimalToNumber } from "@/lib/api-utils";
import type { AttemptStatus, SubmitAttemptResponse } from "@/types/seatready";

export const TIMER_GRACE_MS = 10_000;

export function round2(value: number): number {
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function calculateScore(
  correct: number,
  wrong: number,
  _skipped: number,
  negativeMark: number
): number {
  const safeCorrect = Math.max(0, correct);
  const safeWrong = Math.max(0, wrong);
  const safeNeg = Math.max(0, negativeMark);
  const negativeLoss = round2(safeWrong * safeNeg);
  return round2(safeCorrect - negativeLoss);
}

export function calculateScoreBreakdown(
  correct: number,
  wrong: number,
  skipped: number,
  negativeMark: number
): {
  score: number;
  negativeLoss: number;
  accuracyPercent: number;
} {
  const safeCorrect = Math.max(0, correct);
  const safeWrong = Math.max(0, wrong);
  const safeNeg = Math.max(0, negativeMark);
  const negativeLoss = round2(safeWrong * safeNeg);
  const score = round2(safeCorrect - negativeLoss);
  const attempted = safeCorrect + safeWrong;
  const accuracyPercent = attempted > 0 ? round2((safeCorrect / attempted) * 100) : 0;
  return {
    score,
    negativeLoss,
    accuracyPercent,
  };
}

export function computeDurationSeconds(
  startedAt: Date,
  submittedAt: Date,
  durationMinutes: number
): number {
  const maxSeconds = Math.max(0, Math.floor(durationMinutes * 60));
  const rawSeconds = Math.floor((submittedAt.getTime() - startedAt.getTime()) / 1000);
  return Math.max(0, Math.min(maxSeconds, rawSeconds));
}

export function formatMonthKey(date: Date): string {
  return date.toISOString().slice(0, 7);
}

export async function getActiveSubscription(userId: string) {
  return prisma.subscription.findFirst({
    where: {
      userId,
      status: "ACTIVE",
      expiresAt: {
        gt: new Date(),
      },
    },
    orderBy: {
      expiresAt: "desc",
    },
    select: {
      id: true,
      planId: true,
      startsAt: true,
      expiresAt: true,
      status: true,
    },
  });
}

export async function hasValidSubscription(userId: string): Promise<boolean> {
  const active = await getActiveSubscription(userId);
  return active !== null;
}

export async function submitAttemptTransactional(
  attemptId: string,
  options?: {
    userId?: string;
    isAdmin?: boolean;
    submittedAt?: Date;
  }
): Promise<SubmitAttemptResponse> {
  return prisma.$transaction(
    async (tx) => {
      // Acquire row-level lock on this attempt to prevent double submission races
      const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM attempts WHERE id = ${attemptId} FOR UPDATE
      `;

      if (lockedRows.length === 0) {
        throw new ApiHttpError(404, "Attempt not found", "NOT_FOUND");
      }

      const attempt = await tx.attempt.findUnique({
        where: { id: attemptId },
        include: {
          exam: {
            select: {
              id: true,
              unitId: true,
              durationMinutes: true,
              negativeMark: true,
              examQuestions: {
                orderBy: { position: "asc" },
                select: {
                  questionId: true,
                  question: {
                    select: {
                      correctOption: true,
                    },
                  },
                },
              },
            },
          },
          answers: {
            select: {
              id: true,
              questionId: true,
              selectedOption: true,
            },
          },
        },
      });

      if (!attempt) {
        throw new ApiHttpError(404, "Attempt not found", "NOT_FOUND");
      }

      if (
        options?.userId &&
        !options.isAdmin &&
        attempt.userId !== options.userId
      ) {
        throw new ApiHttpError(
          403,
          "You do not have permission to submit this attempt",
          "FORBIDDEN"
        );
      }

      const negativeMark = decimalToNumber(attempt.exam.negativeMark);

      // Idempotent return if already graded/submitted
      if (attempt.status === "SUBMITTED" || attempt.status === "AUTO_SUBMITTED") {
        return {
          attemptId: attempt.id,
          examId: attempt.examId,
          status: attempt.status as AttemptStatus,
          score: decimalToNumber(attempt.score),
          correctCount: attempt.correctCount,
          wrongCount: attempt.wrongCount,
          skippedCount: attempt.skippedCount,
          negativeLoss: round2(attempt.wrongCount * negativeMark),
          durationSeconds:
            attempt.durationSeconds ??
            computeDurationSeconds(
              attempt.startedAt,
              attempt.submittedAt ?? attempt.expiresAt,
              attempt.exam.durationMinutes
            ),
          isRankedAttempt: attempt.isRankedAttempt,
          rankCached: attempt.rankCached,
          submittedAt: (attempt.submittedAt ?? new Date()).toISOString(),
          alreadySubmitted: true,
        };
      }

      const submittedAt = options?.submittedAt ?? new Date();
      const answerByQuestionId = new Map(
        attempt.answers.map((ans) => [ans.questionId, ans])
      );

      let correctCount = 0;
      let wrongCount = 0;
      let skippedCount = 0;
      const correctAnswerIds: string[] = [];
      const wrongAnswerIds: string[] = [];
      const skippedAnswerIds: string[] = [];

      for (const eq of attempt.exam.examQuestions) {
        const answer = answerByQuestionId.get(eq.questionId);
        if (!answer || !answer.selectedOption) {
          skippedCount += 1;
          if (answer) {
            skippedAnswerIds.push(answer.id);
          }
          continue;
        }

        if (answer.selectedOption === eq.question.correctOption) {
          correctCount += 1;
          correctAnswerIds.push(answer.id);
        } else {
          wrongCount += 1;
          wrongAnswerIds.push(answer.id);
        }
      }

      // Batch update grading flags on saved answers
      if (correctAnswerIds.length > 0) {
        await tx.attemptAnswer.updateMany({
          where: { id: { in: correctAnswerIds } },
          data: { isCorrect: true },
        });
      }
      if (wrongAnswerIds.length > 0) {
        await tx.attemptAnswer.updateMany({
          where: { id: { in: wrongAnswerIds } },
          data: { isCorrect: false },
        });
      }
      if (skippedAnswerIds.length > 0) {
        await tx.attemptAnswer.updateMany({
          where: { id: { in: skippedAnswerIds } },
          data: { isCorrect: null },
        });
      }

      const { score, negativeLoss } = calculateScoreBreakdown(
        correctCount,
        wrongCount,
        skippedCount,
        negativeMark
      );
      const scoreDecimal = new Prisma.Decimal(score.toFixed(2));
      const durationSeconds = computeDurationSeconds(
        attempt.startedAt,
        submittedAt,
        attempt.exam.durationMinutes
      );
      const status: AttemptStatus =
        submittedAt.getTime() > attempt.expiresAt.getTime()
          ? "AUTO_SUBMITTED"
          : "SUBMITTED";

      // Only the student's first submitted attempt on this exam is ranked
      const priorSubmittedCount = await tx.attempt.count({
        where: {
          userId: attempt.userId,
          examId: attempt.examId,
          id: { not: attempt.id },
          status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] },
        },
      });
      const isRankedAttempt = priorSubmittedCount === 0;

      let rankCached: number | null = null;
      if (isRankedAttempt) {
        const strictlyBetterCount = await tx.attempt.count({
          where: {
            examId: attempt.examId,
            status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] },
            isRankedAttempt: true,
            id: { not: attempt.id },
            OR: [
              { score: { gt: scoreDecimal } },
              {
                AND: [
                  { score: { equals: scoreDecimal } },
                  { submittedAt: { lt: submittedAt } },
                ],
              },
              {
                AND: [
                  { score: { equals: scoreDecimal } },
                  { submittedAt: { equals: submittedAt } },
                  { durationSeconds: { lt: durationSeconds } },
                ],
              },
            ],
          },
        });
        rankCached = strictlyBetterCount + 1;
      }

      await tx.attempt.update({
        where: { id: attempt.id },
        data: {
          submittedAt,
          durationSeconds,
          score: scoreDecimal,
          correctCount,
          wrongCount,
          skippedCount,
          isRankedAttempt,
          rankCached,
          status,
        },
      });

      if (isRankedAttempt) {
        const month = formatMonthKey(submittedAt);
        await tx.leaderboardMonthly.upsert({
          where: {
            userId_month_unitId: {
              userId: attempt.userId,
              month,
              unitId: attempt.exam.unitId,
            },
          },
          create: {
            userId: attempt.userId,
            month,
            unitId: attempt.exam.unitId,
            totalScore: scoreDecimal,
            examsTaken: 1,
          },
          update: {
            totalScore: { increment: scoreDecimal },
            examsTaken: { increment: 1 },
          },
        });
      }

      return {
        attemptId: attempt.id,
        examId: attempt.examId,
        status,
        score,
        correctCount,
        wrongCount,
        skippedCount,
        negativeLoss,
        durationSeconds,
        isRankedAttempt,
        rankCached,
        submittedAt: submittedAt.toISOString(),
        alreadySubmitted: false,
      };
    },
    {
      maxWait: 5000,
      timeout: 15000,
    }
  );
}
