import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, jsonError, requireSession } from "@/lib/api-utils";
import type { Stream } from "@/types/seatready";

export const dynamic = "force-dynamic";

const UNIVERSITY_GROUPS = [
  { code: "GST", nameBn: "গুচ্ছ (GST)", nameEn: "GST Cluster" },
  { code: "DU", nameBn: "ঢাবি (DU)", nameEn: "Dhaka Univ (DU)" },
  { code: "RU", nameBn: "রাবি (RU)", nameEn: "Rajshahi Univ (RU)" },
  { code: "CU", nameBn: "চবি (CU)", nameEn: "Chittagong Univ (CU)" },
  { code: "JU", nameBn: "জাবি (JU)", nameEn: "Jahangirnagar (JU)" },
  { code: "HSTU", nameBn: "হাবিপ্রবি (HSTU)", nameEn: "HSTU" },
  { code: "BUP", nameBn: "বিইউপি (BUP)", nameEn: "BUP" },
] as const;

const TIME_PRESETS = [
  { durationMinutes: 10, targetQuestions: 15 },
  { durationMinutes: 15, targetQuestions: 25 },
  { durationMinutes: 30, targetQuestions: 50 },
  { durationMinutes: 60, targetQuestions: 100 },
] as const;

const VALID_GROUPS = new Set<string>(UNIVERSITY_GROUPS.map((u) => u.code));

interface RawGroupCountRow {
  university_group: string;
  question_count: number | bigint;
  year_count: number | bigint;
}

interface RawYearSubjectRow {
  exam_year: number;
  subject_id: string;
  subject_name_bn: string;
  subject_name_en: string;
  cnt: number | bigint;
}

/**
 * Lightweight aggregate endpoint (< 1 KB JSON).
 * NEVER loads question text/options — returns ONLY university & year counts
 * strictly scoped to the authenticated student's stream!
 */
export async function GET(req: Request) {
  try {
    const session = await requireSession();
    const isAdmin = session.user.role === "ADMIN";
    const { searchParams } = new URL(req.url);

    // Strictly lock STUDENT to their own stream (zero cross-stream DB reads)
    let stream: Stream = session.user.stream as Stream;
    if (isAdmin) {
      const requested = searchParams.get("stream")?.toUpperCase();
      if (requested === "SCIENCE" || requested === "COMMERCE" || requested === "ARTS") {
        stream = requested;
      }
    }

    const requestedGroup = searchParams.get("universityGroup")?.trim().toUpperCase();

    // Case 1: Overview of all 7 universities for this student's stream
    if (!requestedGroup) {
      const rows = await prisma.$queryRaw<RawGroupCountRow[]>`
        SELECT
          u.university_group,
          COUNT(q.id)::int AS question_count,
          COUNT(DISTINCT q.exam_year)::int AS year_count
        FROM units u
        LEFT JOIN subjects s ON s.unit_id = u.id
        LEFT JOIN questions q ON q.subject_id = s.id AND q.exam_year IS NOT NULL
        WHERE u.stream IN (${stream}::"Stream", 'ALL'::"Stream")
        GROUP BY u.university_group
      `;

      const countMap = new Map<string, { questionCount: number; yearCount: number }>();
      for (const row of rows) {
        countMap.set(row.university_group.toUpperCase(), {
          questionCount: Number(row.question_count),
          yearCount: Number(row.year_count),
        });
      }

      const universities = UNIVERSITY_GROUPS.map((u) => {
        const stats = countMap.get(u.code) ?? { questionCount: 0, yearCount: 0 };
        return {
          code: u.code,
          nameBn: u.nameBn,
          nameEn: u.nameEn,
          questionCount: stats.questionCount,
          yearCount: stats.yearCount,
        };
      });

      return NextResponse.json({
        stream,
        universities,
        timePresets: TIME_PRESETS,
      });
    }

    // Case 2: Year-by-year breakdown for 1 selected university + student's stream
    if (!VALID_GROUPS.has(requestedGroup)) {
      return jsonError(400, "Invalid university group", "INVALID_UNIVERSITY");
    }

    const unit = await prisma.unit.findFirst({
      where: {
        universityGroup: { equals: requestedGroup, mode: "insensitive" },
        stream: { in: [stream, "ALL"] },
      },
      select: {
        id: true,
        slug: true,
        nameBn: true,
        nameEn: true,
        universityGroup: true,
        stream: true,
      },
    });

    if (!unit) {
      return NextResponse.json({
        stream,
        universityGroup: requestedGroup,
        unit: null,
        years: [],
        timePresets: TIME_PRESETS,
      });
    }

    const yearRows = await prisma.$queryRaw<RawYearSubjectRow[]>`
      SELECT
        q.exam_year,
        s.id AS subject_id,
        s.name_bn AS subject_name_bn,
        s.name_en AS subject_name_en,
        COUNT(q.id)::int AS cnt
      FROM questions q
      INNER JOIN subjects s ON s.id = q.subject_id
      WHERE s.unit_id = ${unit.id}
        AND q.exam_year IS NOT NULL
      GROUP BY q.exam_year, s.id, s.name_bn, s.name_en, s.order_index
      ORDER BY q.exam_year DESC, s.order_index ASC
    `;

    const yearMap = new Map<
      number,
      {
        year: number;
        totalQuestions: number;
        subjects: { subjectId: string; nameBn: string; nameEn: string; count: number }[];
      }
    >();

    for (const row of yearRows) {
      const y = Number(row.exam_year);
      const cnt = Number(row.cnt);
      const entry = yearMap.get(y) ?? { year: y, totalQuestions: 0, subjects: [] };
      entry.totalQuestions += cnt;
      entry.subjects.push({
        subjectId: row.subject_id,
        nameBn: row.subject_name_bn,
        nameEn: row.subject_name_en,
        count: cnt,
      });
      yearMap.set(y, entry);
    }

    return NextResponse.json({
      stream,
      universityGroup: requestedGroup,
      unit,
      years: Array.from(yearMap.values()).sort((a, b) => b.year - a.year),
      timePresets: TIME_PRESETS,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
