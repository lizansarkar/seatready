import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  handleApiError,
  parseJsonBody,
  requireAdmin,
  safeRevalidateCatalog,
} from "@/lib/api-utils";
import { createChapterSchema } from "@/lib/validations/catalog";
import type { ChapterDto } from "@/types/seatready";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get("subjectId")?.trim();

    const chapters = await prisma.chapter.findMany({
      where: subjectId ? { subjectId } : undefined,
      orderBy: [{ subjectId: "asc" }, { nameEn: "asc" }],
      select: {
        id: true,
        subjectId: true,
        nameBn: true,
        nameEn: true,
        _count: { select: { questions: true } },
      },
    });

    const result: ChapterDto[] = chapters.map((c) => ({
      id: c.id,
      subjectId: c.subjectId,
      nameBn: c.nameBn,
      nameEn: c.nameEn,
      questionCount: c._count.questions,
    }));

    return NextResponse.json({ chapters: result });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const data = await parseJsonBody(req, createChapterSchema);

    const created = await prisma.chapter.create({
      data: {
        subjectId: data.subjectId,
        nameBn: data.nameBn,
        nameEn: data.nameEn,
      },
      select: {
        id: true,
        subjectId: true,
        nameBn: true,
        nameEn: true,
      },
    });

    safeRevalidateCatalog();

    return NextResponse.json(
      { chapter: { ...created, questionCount: 0 } },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
