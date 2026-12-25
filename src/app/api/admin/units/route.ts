import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  handleApiError,
  parseJsonBody,
  requireAdmin,
  safeRevalidateCatalog,
} from "@/lib/api-utils";
import { createUnitSchema, streamSchema } from "@/lib/validations/catalog";
import type { Stream, UnitDto } from "@/types/seatready";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const rawStream = searchParams.get("stream");
    const parsedStream = rawStream
      ? streamSchema.safeParse(rawStream.toUpperCase())
      : null;

    const units = await prisma.unit.findMany({
      where:
        parsedStream && parsedStream.success && parsedStream.data !== "ALL"
          ? { stream: parsedStream.data }
          : undefined,
      orderBy: [{ universityGroup: "asc" }, { nameEn: "asc" }],
      select: {
        id: true,
        slug: true,
        nameBn: true,
        nameEn: true,
        universityGroup: true,
        stream: true,
        _count: {
          select: {
            exams: true,
          },
        },
        subjects: {
          orderBy: { orderIndex: "asc" },
          select: {
            id: true,
            unitId: true,
            nameBn: true,
            nameEn: true,
            orderIndex: true,
            _count: { select: { questions: true } },
            chapters: {
              orderBy: { nameEn: "asc" },
              select: {
                id: true,
                subjectId: true,
                nameBn: true,
                nameEn: true,
                _count: { select: { questions: true } },
              },
            },
          },
        },
      },
    });

    const result: UnitDto[] = units.map((u) => ({
      id: u.id,
      slug: u.slug,
      nameBn: u.nameBn,
      nameEn: u.nameEn,
      universityGroup: u.universityGroup,
      stream: u.stream as Stream,
      examCount: u._count.exams,
      subjects: u.subjects.map((s) => ({
        id: s.id,
        unitId: s.unitId,
        nameBn: s.nameBn,
        nameEn: s.nameEn,
        orderIndex: s.orderIndex,
        questionCount: s._count.questions,
        chapters: s.chapters.map((c) => ({
          id: c.id,
          subjectId: c.subjectId,
          nameBn: c.nameBn,
          nameEn: c.nameEn,
          questionCount: c._count.questions,
        })),
      })),
    }));

    return NextResponse.json({ units: result });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const data = await parseJsonBody(req, createUnitSchema);

    const created = await prisma.unit.create({
      data: {
        slug: data.slug,
        nameBn: data.nameBn,
        nameEn: data.nameEn,
        universityGroup: data.universityGroup,
        stream: data.stream,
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

    safeRevalidateCatalog();

    return NextResponse.json(
      {
        unit: {
          ...created,
          stream: created.stream as Stream,
          examCount: 0,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
