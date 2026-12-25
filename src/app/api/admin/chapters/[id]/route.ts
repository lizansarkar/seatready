import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  handleApiError,
  parseJsonBody,
  requireAdmin,
  safeRevalidateCatalog,
} from "@/lib/api-utils";
import { updateChapterSchema } from "@/lib/validations/catalog";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const data = await parseJsonBody(req, updateChapterSchema);

    const updated = await prisma.chapter.update({
      where: { id },
      data,
      select: {
        id: true,
        subjectId: true,
        nameBn: true,
        nameEn: true,
        _count: { select: { questions: true } },
      },
    });

    safeRevalidateCatalog();

    return NextResponse.json({
      chapter: {
        id: updated.id,
        subjectId: updated.subjectId,
        nameBn: updated.nameBn,
        nameEn: updated.nameEn,
        questionCount: updated._count.questions,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;

    await prisma.chapter.delete({ where: { id } });
    safeRevalidateCatalog();

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
