import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import {
  CATALOG_CACHE_TAG,
  decimalToNumber,
  handleApiError,
  toIsoString,
} from "@/lib/api-utils";
import { hasValidSubscription } from "@/lib/scoring";
import { streamSchema } from "@/lib/validations/catalog";
import type { ExamStatus, ExamSummaryDto, Stream } from "@/types/seatready";

function getCachedPublishedExams(
  streamFilter: Stream | "NONE",
  unitId: string,
  universityGroup: string
) {
  return unstable_cache(
    async (): Promise<ExamSummaryDto[]> => {
      const unitWhere: Record<string, unknown> = {};
      if (streamFilter !== "NONE" && streamFilter !== "ALL") {
        unitWhere.stream = { in: [streamFilter, "ALL"] };
      }
      if (universityGroup) {
        unitWhere.universityGroup = {
          equals: universityGroup,
          mode: "insensitive",
        };
      }

      const exams = await prisma.exam.findMany({
        where: {
          status: "PUBLISHED",
          ...(unitId ? { unitId } : {}),
          ...(Object.keys(unitWhere).length > 0 ? { unit: unitWhere } : {}),
        },
        orderBy: [{ isFree: "desc" }, { createdAt: "desc" }],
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
          _count: {
            select: {
              examQuestions: true,
            },
          },
        },
      });

      return exams.map((exam) => ({
        id: exam.id,
        unitId: exam.unitId,
        titleBn: exam.titleBn,
        titleEn: exam.titleEn,
        totalQuestions: exam.totalQuestions,
        questionCount: exam._count.examQuestions,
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
      }));
    },
    ["catalog-exams", streamFilter, unitId, universityGroup.toLowerCase()],
    {
      revalidate: 60,
      tags: [CATALOG_CACHE_TAG],
    }
  )();
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawStream = searchParams.get("stream");
    const unitId = searchParams.get("unitId")?.trim() ?? "";
    const universityGroup = searchParams.get("universityGroup")?.trim() ?? "";

    const session = await auth();

    // Strict server-side stream isolation: students can ONLY fetch their own stream's exams
    let streamFilter: Stream | "NONE" = "NONE";
    if (session?.user?.id && session.user.role === "STUDENT") {
      streamFilter = session.user.stream as Stream;
    } else if (rawStream) {
      const parsed = streamSchema.safeParse(rawStream.toUpperCase());
      if (parsed.success) {
        streamFilter = parsed.data;
      }
    }

    const baseExams = await getCachedPublishedExams(streamFilter, unitId, universityGroup);

    if (!session?.user?.id || baseExams.length === 0) {
      const exams: ExamSummaryDto[] = baseExams.map((exam) => ({
        ...exam,
        activeAttemptId: null,
        latestSubmittedAttemptId: null,
        latestScore: null,
        latestRank: null,
        attemptCount: 0,
        locked: !exam.isFree,
      }));
      return NextResponse.json({ exams });
    }

    const userId = session.user.id;
    const isAdmin = session.user.role === "ADMIN";
    const examIds = baseExams.map((e) => e.id);

    const [hasSub, attempts] = await Promise.all([
      isAdmin ? Promise.resolve(true) : hasValidSubscription(userId),
      prisma.attempt.findMany({
        where: {
          userId,
          examId: { in: examIds },
        },
        orderBy: [{ startedAt: "desc" }],
        select: {
          id: true,
          examId: true,
          status: true,
          score: true,
          rankCached: true,
          expiresAt: true,
          submittedAt: true,
        },
      }),
    ]);

    const nowMs = Date.now();
    const attemptStats = new Map<
      string,
      {
        activeAttemptId: string | null;
        latestSubmittedAttemptId: string | null;
        latestScore: number | null;
        latestRank: number | null;
        attemptCount: number;
        latestSubmittedAtMs: number;
      }
    >();

    for (const att of attempts) {
      const entry = attemptStats.get(att.examId) ?? {
        activeAttemptId: null,
        latestSubmittedAttemptId: null,
        latestScore: null,
        latestRank: null,
        attemptCount: 0,
        latestSubmittedAtMs: -1,
      };
      entry.attemptCount += 1;

      if (
        att.status === "IN_PROGRESS" &&
        !entry.activeAttemptId &&
        att.expiresAt.getTime() + 10_000 > nowMs
      ) {
        entry.activeAttemptId = att.id;
      }

      if (att.status === "SUBMITTED" || att.status === "AUTO_SUBMITTED") {
        const subMs = att.submittedAt?.getTime() ?? 0;
        if (subMs > entry.latestSubmittedAtMs) {
          entry.latestSubmittedAtMs = subMs;
          entry.latestSubmittedAttemptId = att.id;
          entry.latestScore = decimalToNumber(att.score);
          entry.latestRank = att.rankCached;
        }
      }

      attemptStats.set(att.examId, entry);
    }

    const enriched: ExamSummaryDto[] = baseExams.map((exam) => {
      const stats = attemptStats.get(exam.id);
      return {
        ...exam,
        activeAttemptId: stats?.activeAttemptId ?? null,
        latestSubmittedAttemptId: stats?.latestSubmittedAttemptId ?? null,
        latestScore: stats?.latestScore ?? null,
        latestRank: stats?.latestRank ?? null,
        attemptCount: stats?.attemptCount ?? 0,
        locked: !exam.isFree && !hasSub,
      };
    });

    return NextResponse.json({ exams: enriched });
  } catch (err) {
    return handleApiError(err);
  }
}
