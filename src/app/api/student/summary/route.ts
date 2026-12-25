import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  decimalToNumber,
  handleApiError,
  requireSession,
  toIsoString,
} from "@/lib/api-utils";
import { getActiveSubscription, round2 } from "@/lib/scoring";
import type {
  AttemptStatus,
  StudentDashboardSummaryDto,
} from "@/types/seatready";

export async function GET() {
  try {
    const session = await requireSession();
    const userId = session.user.id;

    const [
      submittedAttempts,
      recentAttempts,
      activeMistakeCount,
      masteredMistakeCount,
      activeSubscription,
    ] = await Promise.all([
      prisma.attempt.findMany({
        where: {
          userId,
          status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] },
        },
        select: {
          score: true,
          correctCount: true,
          wrongCount: true,
        },
      }),
      prisma.attempt.findMany({
        where: { userId },
        orderBy: [{ startedAt: "desc" }],
        take: 10,
        select: {
          id: true,
          examId: true,
          score: true,
          rankCached: true,
          status: true,
          isRankedAttempt: true,
          submittedAt: true,
          startedAt: true,
          exam: {
            select: {
              titleBn: true,
              titleEn: true,
              totalQuestions: true,
              unit: {
                select: {
                  nameBn: true,
                  nameEn: true,
                },
              },
              _count: {
                select: { examQuestions: true },
              },
            },
          },
        },
      }),
      prisma.attemptAnswer.count({
        where: {
          isCorrect: false,
          isMastered: false,
          attempt: {
            userId,
            status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] },
          },
        },
      }),
      prisma.attemptAnswer.count({
        where: {
          isCorrect: false,
          isMastered: true,
          attempt: {
            userId,
            status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] },
          },
        },
      }),
      getActiveSubscription(userId),
    ]);

    const totalAttempts = submittedAttempts.length;
    let totalCorrect = 0;
    let totalWrong = 0;
    let scoreSum = 0;

    for (const att of submittedAttempts) {
      totalCorrect += att.correctCount;
      totalWrong += att.wrongCount;
      scoreSum += decimalToNumber(att.score);
    }

    const totalQuestionsSolved = totalCorrect + totalWrong;
    const averageScore =
      totalAttempts > 0 ? round2(scoreSum / totalAttempts) : 0;
    const accuracyPercent =
      totalQuestionsSolved > 0
        ? round2((totalCorrect / totalQuestionsSolved) * 100)
        : 0;

    const dto: StudentDashboardSummaryDto = {
      totalAttempts,
      totalQuestionsSolved,
      averageScore,
      accuracyPercent,
      activeMistakeCount,
      masteredMistakeCount,
      hasActiveSubscription: activeSubscription !== null,
      activeSubscriptionExpiresAt: activeSubscription
        ? activeSubscription.expiresAt.toISOString()
        : null,
      recentAttempts: recentAttempts.map((att) => ({
        id: att.id,
        examId: att.examId,
        examTitleBn: att.exam.titleBn,
        examTitleEn: att.exam.titleEn,
        unitNameBn: att.exam.unit.nameBn,
        unitNameEn: att.exam.unit.nameEn,
        score: decimalToNumber(att.score),
        totalQuestions:
          att.exam._count.examQuestions > 0
            ? att.exam._count.examQuestions
            : att.exam.totalQuestions,
        rankCached: att.rankCached,
        status: att.status as AttemptStatus,
        isRankedAttempt: att.isRankedAttempt,
        submittedAt: toIsoString(att.submittedAt),
        startedAt: att.startedAt.toISOString(),
      })),
    };

    return NextResponse.json(dto);
  } catch (err) {
    return handleApiError(err);
  }
}
