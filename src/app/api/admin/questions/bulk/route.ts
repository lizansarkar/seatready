import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  ApiHttpError,
  handleApiError,
  parseJsonBody,
  requireAdmin,
  safeRevalidateCatalog,
} from "@/lib/api-utils";
import { bulkQuestionsSchema } from "@/lib/validations/catalog";
import type { BulkQuestionUploadResponse } from "@/types/seatready";

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const items = await parseJsonBody(req, bulkQuestionsSchema);

    const uniqueSubjectIds = Array.from(new Set(items.map((item) => item.subjectId)));
    const uniqueChapterIds = Array.from(
      new Set(
        items
          .map((item) => item.chapterId)
          .filter((id): id is string => Boolean(id))
      )
    );

    const [subjects, chapters] = await Promise.all([
      prisma.subject.findMany({
        where: { id: { in: uniqueSubjectIds } },
        select: { id: true },
      }),
      uniqueChapterIds.length > 0
        ? prisma.chapter.findMany({
            where: { id: { in: uniqueChapterIds } },
            select: { id: true, subjectId: true },
          })
        : Promise.resolve([]),
    ]);

    const validSubjectSet = new Set(subjects.map((s) => s.id));
    const missingSubjects = uniqueSubjectIds.filter(
      (id) => !validSubjectSet.has(id)
    );
    if (missingSubjects.length > 0) {
      throw new ApiHttpError(
        400,
        `Invalid subjectId(s): ${missingSubjects.join(", ")}`,
        "INVALID_SUBJECT"
      );
    }

    const chapterSubjectMap = new Map(chapters.map((c) => [c.id, c.subjectId]));
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.chapterId) {
        const ownerSubjectId = chapterSubjectMap.get(item.chapterId);
        if (!ownerSubjectId || ownerSubjectId !== item.subjectId) {
          throw new ApiHttpError(
            400,
            `Row ${i + 1}: chapterId "${item.chapterId}" does not belong to subjectId "${item.subjectId}"`,
            "INVALID_CHAPTER"
          );
        }
      }
    }

    const createdIds = await prisma.$transaction(
      async (tx) => {
        const created = await tx.question.createManyAndReturn({
          data: items.map((item) => ({
            subjectId: item.subjectId,
            chapterId: item.chapterId ?? null,
            questionTextBn: item.questionTextBn,
            questionTextEn: item.questionTextEn ?? null,
            optionABn: item.optionABn,
            optionAEn: item.optionAEn ?? null,
            optionBBn: item.optionBBn,
            optionBEn: item.optionBEn ?? null,
            optionCBn: item.optionCBn,
            optionCEn: item.optionCEn ?? null,
            optionDBn: item.optionDBn,
            optionDEn: item.optionDEn ?? null,
            correctOption: item.correctOption,
            explanationBn: item.explanationBn ?? null,
            explanationEn: item.explanationEn ?? null,
            examTrapBn: item.examTrapBn ?? null,
            examTrapEn: item.examTrapEn ?? null,
            sourceYear: item.sourceYear ?? null,
            difficulty: item.difficulty ?? "MEDIUM",
          })),
          select: { id: true },
        });
        return created.map((q) => q.id);
      },
      { maxWait: 10000, timeout: 30000 }
    );

    safeRevalidateCatalog();

    const response: BulkQuestionUploadResponse = {
      insertedCount: createdIds.length,
      questionIds: createdIds,
    };

    return NextResponse.json(response, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
