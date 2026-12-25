import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  ApiHttpError,
  handleApiError,
  parseJsonBody,
  requireAdmin,
  safeRevalidateCatalog,
} from "@/lib/api-utils";
import { updateQuestionSchema } from "@/lib/validations/catalog";
import type { AdminQuestionDto, Difficulty, OptionKey } from "@/types/seatready";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const data = await parseJsonBody(req, updateQuestionSchema);

    const existing = await prisma.question.findUnique({
      where: { id },
      select: { id: true, subjectId: true, chapterId: true },
    });
    if (!existing) {
      throw new ApiHttpError(404, "Question not found", "NOT_FOUND");
    }

    const effectiveSubjectId = data.subjectId ?? existing.subjectId;
    const effectiveChapterId =
      data.chapterId !== undefined ? data.chapterId : existing.chapterId;

    if (data.subjectId !== undefined) {
      const subject = await prisma.subject.findUnique({
        where: { id: data.subjectId },
        select: { id: true },
      });
      if (!subject) {
        throw new ApiHttpError(
          400,
          "Referenced subject does not exist",
          "INVALID_SUBJECT"
        );
      }
    }

    if (effectiveChapterId) {
      const chapter = await prisma.chapter.findFirst({
        where: { id: effectiveChapterId, subjectId: effectiveSubjectId },
        select: { id: true },
      });
      if (!chapter) {
        throw new ApiHttpError(
          400,
          "Referenced chapter does not belong to the question's subject",
          "INVALID_CHAPTER"
        );
      }
    }

    const updated = await prisma.question.update({
      where: { id },
      data,
      include: {
        subject: {
          select: {
            nameBn: true,
            nameEn: true,
            unitId: true,
            unit: { select: { nameEn: true } },
          },
        },
        chapter: {
          select: { nameBn: true, nameEn: true },
        },
      },
    });

    safeRevalidateCatalog();

    const dto: AdminQuestionDto = {
      id: updated.id,
      subjectId: updated.subjectId,
      chapterId: updated.chapterId,
      subjectNameBn: updated.subject.nameBn,
      subjectNameEn: updated.subject.nameEn,
      chapterNameBn: updated.chapter?.nameBn ?? null,
      chapterNameEn: updated.chapter?.nameEn ?? null,
      unitId: updated.subject.unitId,
      unitNameEn: updated.subject.unit.nameEn,
      questionTextBn: updated.questionTextBn,
      questionTextEn: updated.questionTextEn,
      optionABn: updated.optionABn,
      optionAEn: updated.optionAEn,
      optionBBn: updated.optionBBn,
      optionBEn: updated.optionBEn,
      optionCBn: updated.optionCBn,
      optionCEn: updated.optionCEn,
      optionDBn: updated.optionDBn,
      optionDEn: updated.optionDEn,
      correctOption: updated.correctOption as OptionKey,
      explanationBn: updated.explanationBn,
      explanationEn: updated.explanationEn,
      examTrapBn: updated.examTrapBn,
      examTrapEn: updated.examTrapEn,
      sourceYear: updated.sourceYear,
      difficulty: updated.difficulty as Difficulty,
      createdAt: updated.createdAt.toISOString(),
    };

    return NextResponse.json({ question: dto });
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

    await prisma.question.delete({ where: { id } });
    safeRevalidateCatalog();

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
