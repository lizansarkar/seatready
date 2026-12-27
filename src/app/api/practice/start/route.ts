import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import {
  handleApiError,
  jsonError,
  parseJsonBody,
  requireSession,
  safeRevalidateCatalog,
} from "@/lib/api-utils";
import { round2 } from "@/lib/scoring";
import type { Stream } from "@/types/seatready";

const startPracticeSchema = z.object({
  universityGroup: z.enum([
    "GST", "DU", "RU", "CU", "JU", "HSTU", "BUP",
    "BUET", "CUET", "KUET", "RUET",
  ]),
  year: z.number().int().min(2015).max(2030),
  durationMinutes: z.union([
    z.literal(10),
    z.literal(15),
    z.literal(30),
    z.literal(60),
  ]),
  stream: z.enum(["SCIENCE", "COMMERCE", "ARTS"]).optional(),
});

const DURATION_TO_TARGET: Record<number, number> = {
  10: 15,
  15: 25,
  30: 50,
  60: 100,
};

/**
 * Picks up to `target` question IDs proportionally across subjects so a 30-min / 50-Q
 * GST C exam still maintains the real 35:35:15:15 subject balance (~18:17:8:7).
 */
function pickBalancedBySubject(
  rows: { id: string; subjectId: string }[],
  target: number
): string[] {
  if (rows.length <= target) {
    return rows.map((r) => r.id);
  }

  const bySubject = new Map<string, string[]>();
  const subjectOrder: string[] = [];
  for (const row of rows) {
    let list = bySubject.get(row.subjectId);
    if (!list) {
      list = [];
      bySubject.set(row.subjectId, list);
      subjectOrder.push(row.subjectId);
    }
    list.push(row.id);
  }

  const total = rows.length;
  const allocations = subjectOrder.map((subjectId) => {
    const list = bySubject.get(subjectId)!;
    const exact = (list.length / total) * target;
    const base = Math.min(list.length, Math.floor(exact));
    return { subjectId, base, rem: exact - base, max: list.length };
  });

  let assigned = allocations.reduce((sum, a) => sum + a.base, 0);
  const byRem = [...allocations].sort((a, b) => b.rem - a.rem);
  for (const a of byRem) {
    if (assigned >= target) break;
    if (a.base < a.max) {
      a.base += 1;
      assigned += 1;
    }
  }

  const picked: string[] = [];
  for (const a of allocations) {
    const list = bySubject.get(a.subjectId)!;
    picked.push(...list.slice(0, a.base));
  }
  return picked.slice(0, target);
}

/**
 * Creates or reuses a stream-locked, year-locked, time-scaled Exam record
 * fetching ONLY that exact university + stream + year's IDs — zero bloat!
 */
export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const isAdmin = session.user.role === "ADMIN";
    const data = await parseJsonBody(req, startPracticeSchema);

    // Strictly enforce student's registered stream
    const stream: Stream = isAdmin && data.stream
      ? data.stream
      : (session.user.stream as Stream);

    const unit = await prisma.unit.findFirst({
      where: {
        universityGroup: { equals: data.universityGroup, mode: "insensitive" },
        stream: { in: [stream, "ALL"] },
      },
      select: {
        id: true,
        nameBn: true,
        nameEn: true,
        universityGroup: true,
        stream: true,
      },
    });

    if (!unit) {
      return jsonError(
        404,
        "No unit configured for your stream at this university yet.",
        "UNIT_NOT_FOUND"
      );
    }

    // Query ONLY IDs + subjectId for the exact chosen year (zero text/options loaded!)
    const candidateRows = await prisma.question.findMany({
      where: {
        subject: { unitId: unit.id },
        examYear: data.year,
      },
      orderBy: [{ subject: { orderIndex: "asc" } }, { id: "asc" }],
      select: {
        id: true,
        subjectId: true,
      },
    });

    if (candidateRows.length === 0) {
      return jsonError(
        404,
        "No questions available for the selected university and year yet.",
        "NO_QUESTIONS_FOR_YEAR"
      );
    }

    const targetCount = DURATION_TO_TARGET[data.durationMinutes] ?? 50;
    const selectedIds = pickBalancedBySubject(candidateRows, targetCount);

    const examId = `practice-${data.universityGroup.toLowerCase()}-${stream.toLowerCase()}-${data.year}-${data.durationMinutes}m`;
    const titleBn = `${data.universityGroup} ${unit.stream === "COMMERCE" ? "সি" : unit.stream === "SCIENCE" ? "ক" : "খ"} ইউনিট — ${data.year} প্রশ্নব্যাংক (${selectedIds.length} MCQ)`;
    const titleEn = `${data.universityGroup} (${stream}) — ${data.year} Practice (${selectedIds.length} MCQs)`;
    const passMark = round2(selectedIds.length * 0.3);

    await prisma.$transaction(async (tx) => {
      await tx.exam.upsert({
        where: { id: examId },
        update: {
          titleBn,
          titleEn,
          totalQuestions: selectedIds.length,
          durationMinutes: data.durationMinutes,
          negativeMark: 0.25,
          passMark,
          isFree: true,
          status: "PUBLISHED",
        },
        create: {
          id: examId,
          unitId: unit.id,
          titleBn,
          titleEn,
          totalQuestions: selectedIds.length,
          durationMinutes: data.durationMinutes,
          negativeMark: 0.25,
          passMark,
          isFree: true,
          status: "PUBLISHED",
        },
      });

      const existingCount = await tx.examQuestion.count({ where: { examId } });
      if (existingCount !== selectedIds.length) {
        await tx.examQuestion.deleteMany({ where: { examId } });
        await tx.examQuestion.createMany({
          data: selectedIds.map((questionId, idx) => ({
            examId,
            questionId,
            position: idx + 1,
          })),
          skipDuplicates: true,
        });
      }
    });

    safeRevalidateCatalog();

    return NextResponse.json({
      examId,
      universityGroup: data.universityGroup,
      stream,
      year: data.year,
      durationMinutes: data.durationMinutes,
      totalQuestions: selectedIds.length,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
