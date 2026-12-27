import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import {
  CATALOG_CACHE_TAG,
  handleApiError,
  requireSession,
} from "@/lib/api-utils";
import type { Stream } from "@/types/seatready";

export const dynamic = "force-dynamic";

const UNIVERSITY_GROUPS = [
  { code: "GST", nameBn: "গুচ্ছ (GST)", nameEn: "GST Cluster", engineeringOnly: false },
  { code: "DU", nameBn: "ঢাবি (DU)", nameEn: "Dhaka Univ (DU)", engineeringOnly: false },
  { code: "RU", nameBn: "রাবি (RU)", nameEn: "Rajshahi Univ (RU)", engineeringOnly: false },
  { code: "CU", nameBn: "চবি (CU)", nameEn: "Chittagong Univ (CU)", engineeringOnly: false },
  { code: "JU", nameBn: "জাবি (JU)", nameEn: "Jahangirnagar (JU)", engineeringOnly: false },
  { code: "HSTU", nameBn: "হাবিপ্রবি (HSTU)", nameEn: "HSTU", engineeringOnly: false },
  { code: "BUP", nameBn: "বিইউপি (BUP)", nameEn: "BUP", engineeringOnly: false },
  { code: "BUET", nameBn: "বুয়েট (BUET)", nameEn: "BUET", engineeringOnly: true },
  { code: "CUET", nameBn: "চুয়েট (CUET)", nameEn: "CUET", engineeringOnly: true },
  { code: "KUET", nameBn: "কুয়েট (KUET)", nameEn: "KUET", engineeringOnly: true },
  { code: "RUET", nameBn: "রুয়েট (RUET)", nameEn: "RUET", engineeringOnly: true },
] as const;

const TIME_PRESETS = [
  { durationMinutes: 10, targetQuestions: 15 },
  { durationMinutes: 15, targetQuestions: 25 },
  { durationMinutes: 30, targetQuestions: 50 },
  { durationMinutes: 60, targetQuestions: 100 },
] as const;

interface RawAggregateRow {
  university_group: string;
  exam_year: number | null;
  subject_id: string | null;
  subject_name_bn: string | null;
  subject_name_en: string | null;
  order_index: number | null;
  cnt: number | bigint;
}

interface YearStat {
  year: number;
  totalQuestions: number;
  subjects: {
    subjectId: string;
    nameBn: string;
    nameEn: string;
    count: number;
  }[];
}

interface CachedPracticeOptions {
  stream: Stream;
  universities: {
    code: string;
    nameBn: string;
    nameEn: string;
    questionCount: number;
    yearCount: number;
    years: YearStat[];
  }[];
  timePresets: typeof TIME_PRESETS;
}

/**
 * 1 SINGLE cached SQL query returns ALL 7 universities + ALL years + ALL subject counts
 * for a given stream (< 4 KB JSON, < 5ms on warm cache — zero second-call waterfalls!).
 */
function getCachedPracticeOptions(stream: Stream) {
  return unstable_cache(
    async (): Promise<CachedPracticeOptions> => {
      const rows = await prisma.$queryRaw<RawAggregateRow[]>`
        SELECT
          UPPER(u.university_group) AS university_group,
          q.exam_year,
          s.id AS subject_id,
          s.name_bn AS subject_name_bn,
          s.name_en AS subject_name_en,
          s.order_index,
          COUNT(q.id)::int AS cnt
        FROM units u
        INNER JOIN subjects s ON s.unit_id = u.id
        INNER JOIN questions q ON q.subject_id = s.id AND q.exam_year IS NOT NULL
        WHERE u.stream IN (${stream}::"Stream", 'ALL'::"Stream")
        GROUP BY
          UPPER(u.university_group),
          q.exam_year,
          s.id,
          s.name_bn,
          s.name_en,
          s.order_index
        ORDER BY
          UPPER(u.university_group) ASC,
          q.exam_year DESC,
          s.order_index ASC
      `;

      const uniYearMap = new Map<string, Map<number, YearStat>>();
      for (const row of rows) {
        if (!row.exam_year || !row.subject_id) continue;
        const group = row.university_group.toUpperCase();
        const year = Number(row.exam_year);
        const cnt = Number(row.cnt);

        let yearsMap = uniYearMap.get(group);
        if (!yearsMap) {
          yearsMap = new Map();
          uniYearMap.set(group, yearsMap);
        }

        let ys = yearsMap.get(year);
        if (!ys) {
          ys = { year, totalQuestions: 0, subjects: [] };
          yearsMap.set(year, ys);
        }

        ys.totalQuestions += cnt;
        ys.subjects.push({
          subjectId: row.subject_id,
          nameBn: row.subject_name_bn ?? "",
          nameEn: row.subject_name_en ?? "",
          count: cnt,
        });
      }

      const visibleGroups = UNIVERSITY_GROUPS.filter(
        (u) => !u.engineeringOnly || stream === "SCIENCE"
      );

      const universities = visibleGroups.map((u) => {
        const yearsMap = uniYearMap.get(u.code);
        const years = yearsMap
          ? Array.from(yearsMap.values()).sort((a, b) => b.year - a.year)
          : [];
        const questionCount = years.reduce((sum, y) => sum + y.totalQuestions, 0);
        return {
          code: u.code,
          nameBn: u.nameBn,
          nameEn: u.nameEn,
          questionCount,
          yearCount: years.length,
          years,
        };
      });

      return {
        stream,
        universities,
        timePresets: TIME_PRESETS,
      };
    },
    ["practice-options-v3", stream],
    {
      revalidate: 60,
      tags: [CATALOG_CACHE_TAG],
    }
  )();
}

export async function GET(req: Request) {
  try {
    const session = await requireSession();
    const isAdmin = session.user.role === "ADMIN";
    const { searchParams } = new URL(req.url);

    // Strictly lock students to their registered stream (zero cross-stream reads)
    let stream: Stream = session.user.stream as Stream;
    if (isAdmin) {
      const requested = searchParams.get("stream")?.toUpperCase();
      if (
        requested === "SCIENCE" ||
        requested === "COMMERCE" ||
        requested === "ARTS"
      ) {
        stream = requested;
      }
    }

    const t0 = performance.now();
    const data = await getCachedPracticeOptions(stream);
    const durMs = Math.round(performance.now() - t0);
    const requestedGroup = searchParams.get("universityGroup")?.trim().toUpperCase();

    const headers = {
      "Cache-Control": "private, max-age=60, stale-while-revalidate=120",
      "Server-Timing": `db;dur=${durMs}`,
    };

    // Backward-compatible subset if caller asks for one specific universityGroup
    if (requestedGroup) {
      const match = data.universities.find((u) => u.code === requestedGroup);
      return NextResponse.json(
        {
          stream: data.stream,
          universityGroup: requestedGroup,
          years: match?.years ?? [],
          timePresets: data.timePresets,
        },
        { headers }
      );
    }

    return NextResponse.json(data, { headers });
  } catch (err) {
    return handleApiError(err);
  }
}
