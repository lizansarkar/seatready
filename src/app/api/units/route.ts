import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { CATALOG_CACHE_TAG, handleApiError } from "@/lib/api-utils";
import { streamSchema } from "@/lib/validations/catalog";
import type { Stream, UnitDto } from "@/types/seatready";

function getCachedUnits(streamFilter: Stream | "NONE") {
  return unstable_cache(
    async (): Promise<UnitDto[]> => {
      const where =
        streamFilter === "NONE" || streamFilter === "ALL"
          ? {}
          : {
              stream: {
                in: [streamFilter, "ALL"] as Stream[],
              },
            };

      const units = await prisma.unit.findMany({
        where,
        orderBy: [{ universityGroup: "asc" }, { nameEn: "asc" }],
        select: {
          id: true,
          slug: true,
          nameBn: true,
          nameEn: true,
          universityGroup: true,
          stream: true,
          subjects: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              unitId: true,
              nameBn: true,
              nameEn: true,
              orderIndex: true,
              _count: {
                select: {
                  questions: true,
                },
              },
            },
          },
          _count: {
            select: {
              exams: {
                where: { status: "PUBLISHED" },
              },
            },
          },
        },
      });

      return units.map((unit) => ({
        id: unit.id,
        slug: unit.slug,
        nameBn: unit.nameBn,
        nameEn: unit.nameEn,
        universityGroup: unit.universityGroup,
        stream: unit.stream as Stream,
        examCount: unit._count.exams,
        subjects: unit.subjects.map((subject) => ({
          id: subject.id,
          unitId: subject.unitId,
          nameBn: subject.nameBn,
          nameEn: subject.nameEn,
          orderIndex: subject.orderIndex,
          questionCount: subject._count.questions,
        })),
      }));
    },
    ["catalog-units", streamFilter],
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

    let streamFilter: Stream | "NONE" = "NONE";
    if (rawStream) {
      const parsed = streamSchema.safeParse(rawStream.toUpperCase());
      if (parsed.success) {
        streamFilter = parsed.data;
      }
    }

    const units = await getCachedUnits(streamFilter);
    return NextResponse.json({ units });
  } catch (err) {
    return handleApiError(err);
  }
}
