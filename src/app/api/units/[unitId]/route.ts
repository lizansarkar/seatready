import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import {
  CATALOG_CACHE_TAG,
  handleApiError,
  jsonError,
} from "@/lib/api-utils";
import type { Stream, UnitDto } from "@/types/seatready";

function getCachedUnitByIdOrSlug(unitId: string) {
  return unstable_cache(
    async (): Promise<UnitDto | null> => {
      const unit = await prisma.unit.findFirst({
        where: {
          OR: [{ id: unitId }, { slug: unitId }],
        },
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
              chapters: {
                orderBy: { nameEn: "asc" },
                select: {
                  id: true,
                  subjectId: true,
                  nameBn: true,
                  nameEn: true,
                  _count: {
                    select: {
                      questions: true,
                    },
                  },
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

      if (!unit) return null;

      return {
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
          chapters: subject.chapters.map((chapter) => ({
            id: chapter.id,
            subjectId: chapter.subjectId,
            nameBn: chapter.nameBn,
            nameEn: chapter.nameEn,
            questionCount: chapter._count.questions,
          })),
        })),
      };
    },
    ["catalog-unit-detail", unitId],
    {
      revalidate: 60,
      tags: [CATALOG_CACHE_TAG],
    }
  )();
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ unitId: string }> }
) {
  try {
    const { unitId } = await context.params;
    const unit = await getCachedUnitByIdOrSlug(unitId);

    if (!unit) {
      return jsonError(404, "Unit not found", "NOT_FOUND");
    }

    return NextResponse.json({ unit });
  } catch (err) {
    return handleApiError(err);
  }
}
