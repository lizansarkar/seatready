import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import {
  decimalToNumber,
  handleApiError,
  jsonError,
  toIsoString,
} from "@/lib/api-utils";
import { hasValidSubscription } from "@/lib/scoring";
import type { ExamDetailDto, ExamStatus, Stream } from "@/types/seatready";

export async function GET(
  _req: Request,
  context: { params: Promise<{ examId: string }> }
) {
  try {
    const { examId } = await context.params;
    const session = await auth();
    const isAdmin = session?.user?.role === "ADMIN";

    const exam = await prisma.exam.findFirst({
      where: {
        id: examId,
        ...(isAdmin ? {} : { status: "PUBLISHED" }),
      },
      select: {
        id: true,
        unitId: true,
        titleBn: true,
        titleEn: true,
        totalQuestions: true,
        durationMinutes: true,
        negativeMark: true,
        passMark: true,
        isFree: true,
        startsAt: true,
        endsAt: true,
        status: true,
        createdAt: true,
        unit: {
          select: {
            id: true,
            slug: true,
            nameBn: true,
            nameEn: true,
            universityGroup: true,
            stream: true,
          },
        },
        examQuestions: {
          select: {
            question: {
              select: {
                subject: {
                  select: {
                    id: true,
                    nameBn: true,
                    nameEn: true,
                    orderIndex: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!exam) {
      return jsonError(404, "Exam not found", "NOT_FOUND");
    }

    const subjectMap = new Map<
      string,
      {
        id: string;
        nameBn: string;
        nameEn: string;
        orderIndex: number;
        questionCount: number;
      }
    >();

    for (const eq of exam.examQuestions) {
      const subj = eq.question.subject;
      const existing = subjectMap.get(subj.id);
      if (existing) {
        existing.questionCount += 1;
      } else {
        subjectMap.set(subj.id, {
          id: subj.id,
          nameBn: subj.nameBn,
          nameEn: subj.nameEn,
          orderIndex: subj.orderIndex,
          questionCount: 1,
        });
      }
    }

    const subjects = Array.from(subjectMap.values())
      .sort((a, b) => a.orderIndex - b.orderIndex || a.nameEn.localeCompare(b.nameEn))
      .map(({ id, nameBn, nameEn, questionCount }) => ({
        id,
        nameBn,
        nameEn,
        questionCount,
      }));

    let activeAttemptId: string | null = null;
    let latestSubmittedAttemptId: string | null = null;
    let latestScore: number | null = null;
    let latestRank: number | null = null;
    let attemptCount = 0;
    let locked = !exam.isFree;

    if (session?.user?.id) {
      const [hasSub, attempts] = await Promise.all([
        isAdmin ? Promise.resolve(true) : hasValidSubscription(session.user.id),
        prisma.attempt.findMany({
          where: {
            userId: session.user.id,
            examId: exam.id,
          },
          orderBy: { startedAt: "desc" },
          select: {
            id: true,
            status: true,
            score: true,
            rankCached: true,
            expiresAt: true,
            submittedAt: true,
          },
        }),
      ]);

      locked = !exam.isFree && !hasSub;
      attemptCount = attempts.length;
      const nowMs = Date.now();
      let latestSubmittedAtMs = -1;

      for (const att of attempts) {
        if (
          att.status === "IN_PROGRESS" &&
          !activeAttemptId &&
          att.expiresAt.getTime() + 10_000 > nowMs
        ) {
          activeAttemptId = att.id;
        }
        if (att.status === "SUBMITTED" || att.status === "AUTO_SUBMITTED") {
          const subMs = att.submittedAt?.getTime() ?? 0;
          if (subMs > latestSubmittedAtMs) {
            latestSubmittedAtMs = subMs;
            latestSubmittedAttemptId = att.id;
            latestScore = decimalToNumber(att.score);
            latestRank = att.rankCached;
          }
        }
      }
    }

    const dto: ExamDetailDto = {
      id: exam.id,
      unitId: exam.unitId,
      titleBn: exam.titleBn,
      titleEn: exam.titleEn,
      totalQuestions: exam.totalQuestions,
      questionCount: exam.examQuestions.length,
      durationMinutes: exam.durationMinutes,
      negativeMark: decimalToNumber(exam.negativeMark),
      passMark: decimalToNumber(exam.passMark),
      isFree: exam.isFree,
      startsAt: toIsoString(exam.startsAt),
      endsAt: toIsoString(exam.endsAt),
      status: exam.status as ExamStatus,
      createdAt: exam.createdAt.toISOString(),
      unit: {
        id: exam.unit.id,
        slug: exam.unit.slug,
        nameBn: exam.unit.nameBn,
        nameEn: exam.unit.nameEn,
        universityGroup: exam.unit.universityGroup,
        stream: exam.unit.stream as Stream,
      },
      subjects,
      activeAttemptId,
      latestSubmittedAttemptId,
      latestScore,
      latestRank,
      attemptCount,
      locked,
    };

    return NextResponse.json({ exam: dto });
  } catch (err) {
    return handleApiError(err);
  }
}
