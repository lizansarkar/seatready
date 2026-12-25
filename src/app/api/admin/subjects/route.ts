import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  handleApiError,
  parseJsonBody,
  requireAdmin,
  safeRevalidateCatalog,
} from "@/lib/api-utils";
import { createSubjectSchema } from "@/lib/validations/catalog";
import type { SubjectDto } from "@/types/seatready";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const unitId = searchParams.get("unitId")?.trim();

    const subjects = await prisma.subject.findMany({
      where: unitId ? { unitId } : undefined,
      orderBy: [{ unitId: "asc" }, { orderIndex: "asc" }, { nameEn: "asc" }],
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
    });

    const result: SubjectDto[] = subjects.map((s) => ({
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
    }));

    return NextResponse.json({ subjects: result });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const data = await parseJsonBody(req, createSubjectSchema);

    const created = await prisma.subject.create({
      data: {
        unitId: data.unitId,
        nameBn: data.nameBn,
        nameEn: data.nameEn,
        orderIndex: data.orderIndex,
      },
      select: {
        id: true,
        unitId: true,
        nameBn: true,
        nameEn: true,
        orderIndex: true,
      },
    });

    safeRevalidateCatalog();

    return NextResponse.json(
      { subject: { ...created, questionCount: 0 } },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
