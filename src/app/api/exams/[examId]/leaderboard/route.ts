import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { decimalToNumber, handleApiError, jsonError } from "@/lib/api-utils";
import type {
  LeaderboardEntryDto,
  LeaderboardResponse,
  Stream,
} from "@/types/seatready";

interface RawLeaderboardRow {
  rank: number | bigint;
  user_id: string;
  user_name: string;
  stream: string;
  score: unknown;
  correct_count: number;
  wrong_count: number;
  skipped_count: number;
  duration_seconds: number | null;
  submitted_at: Date;
}

interface CachedLeaderboardPayload {
  exam: LeaderboardResponse["exam"];
  totalParticipants: number;
  entries: Omit<LeaderboardEntryDto, "isCurrentUser">[];
  cachedAt: string;
}

function getCachedExamLeaderboard(examId: string) {
  return unstable_cache(
    async (): Promise<CachedLeaderboardPayload | null> => {
      const exam = await prisma.exam.findFirst({
        where: {
          id: examId,
          status: "PUBLISHED",
        },
        select: {
          id: true,
          titleBn: true,
          titleEn: true,
          totalQuestions: true,
          negativeMark: true,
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
      });

      if (!exam) return null;

      const [totalParticipants, rawRows] = await Promise.all([
        prisma.attempt.count({
          where: {
            examId: exam.id,
            status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] },
            isRankedAttempt: true,
          },
        }),
        prisma.$queryRaw<RawLeaderboardRow[]>`
          SELECT
            RANK() OVER (
              ORDER BY a.score DESC, a.submitted_at ASC, a.duration_seconds ASC
            )::int AS rank,
            u.id AS user_id,
            u.name AS user_name,
            u.stream AS stream,
            a.score AS score,
            a.correct_count AS correct_count,
            a.wrong_count AS wrong_count,
            a.skipped_count AS skipped_count,
            a.duration_seconds AS duration_seconds,
            a.submitted_at AS submitted_at
          FROM attempts a
          INNER JOIN users u ON u.id = a.user_id
          WHERE a.exam_id = ${exam.id}
            AND a.status IN ('SUBMITTED', 'AUTO_SUBMITTED')
            AND a.is_ranked_attempt = true
          ORDER BY a.score DESC, a.submitted_at ASC, a.duration_seconds ASC
          LIMIT 100
        `,
      ]);

      return {
        exam: {
          id: exam.id,
          titleBn: exam.titleBn,
          titleEn: exam.titleEn,
          unitNameBn: exam.unit.nameBn,
          unitNameEn: exam.unit.nameEn,
          totalQuestions:
            exam._count.examQuestions > 0
              ? exam._count.examQuestions
              : exam.totalQuestions,
          negativeMark: decimalToNumber(exam.negativeMark),
        },
        totalParticipants,
        entries: rawRows.map((row) => ({
          rank: Number(row.rank),
          userId: row.user_id,
          userName: row.user_name,
          stream: row.stream as Stream,
          score: decimalToNumber(row.score as number | string),
          correctCount: row.correct_count,
          wrongCount: row.wrong_count,
          skippedCount: row.skipped_count,
          durationSeconds: row.duration_seconds,
          submittedAt: new Date(row.submitted_at).toISOString(),
        })),
        cachedAt: new Date().toISOString(),
      };
    },
    ["exam-leaderboard", examId],
    {
      revalidate: 60,
      tags: [`leaderboard-${examId}`],
    }
  )();
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ examId: string }> }
) {
  try {
    const { examId } = await context.params;
    const [cached, session] = await Promise.all([
      getCachedExamLeaderboard(examId),
      auth(),
    ]);

    if (!cached) {
      return jsonError(404, "Exam not found", "NOT_FOUND");
    }

    const currentUserId = session?.user?.id ?? null;

    const entries: LeaderboardEntryDto[] = cached.entries.map((entry) => ({
      ...entry,
      isCurrentUser: currentUserId !== null && entry.userId === currentUserId,
    }));

    let currentUserEntry: LeaderboardEntryDto | null =
      entries.find((e) => e.isCurrentUser) ?? null;

    // If signed-in user ranked outside top 100, compute their exact rank row
    if (currentUserId && !currentUserEntry) {
      const userRows = await prisma.$queryRaw<RawLeaderboardRow[]>`
        WITH ranked AS (
          SELECT
            RANK() OVER (
              ORDER BY a.score DESC, a.submitted_at ASC, a.duration_seconds ASC
            )::int AS rank,
            u.id AS user_id,
            u.name AS user_name,
            u.stream AS stream,
            a.score AS score,
            a.correct_count AS correct_count,
            a.wrong_count AS wrong_count,
            a.skipped_count AS skipped_count,
            a.duration_seconds AS duration_seconds,
            a.submitted_at AS submitted_at
          FROM attempts a
          INNER JOIN users u ON u.id = a.user_id
          WHERE a.exam_id = ${examId}
            AND a.status IN ('SUBMITTED', 'AUTO_SUBMITTED')
            AND a.is_ranked_attempt = true
        )
        SELECT * FROM ranked WHERE user_id = ${currentUserId} LIMIT 1
      `;

      const mine = userRows[0];
      if (mine) {
        currentUserEntry = {
          rank: Number(mine.rank),
          userId: mine.user_id,
          userName: mine.user_name,
          stream: mine.stream as Stream,
          score: decimalToNumber(mine.score as number | string),
          correctCount: mine.correct_count,
          wrongCount: mine.wrong_count,
          skippedCount: mine.skipped_count,
          durationSeconds: mine.duration_seconds,
          submittedAt: new Date(mine.submitted_at).toISOString(),
          isCurrentUser: true,
        };
      }
    }

    const response: LeaderboardResponse = {
      exam: cached.exam,
      totalParticipants: cached.totalParticipants,
      currentUserEntry,
      entries,
      cachedAt: cached.cachedAt,
    };

    return NextResponse.json(response);
  } catch (err) {
    return handleApiError(err);
  }
}
