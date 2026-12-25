import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, requireSession } from "@/lib/api-utils";
import type {
  Difficulty,
  MistakeGroupDto,
  MistakeItemDto,
  MistakesResponse,
  OptionKey,
} from "@/types/seatready";

export async function GET(req: Request) {
  try {
    const session = await requireSession();
    const userId = session.user.id;
    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get("subjectId")?.trim() || undefined;
    const rawMastered = searchParams.get("mastered");

    const masteredFilter =
      rawMastered === "true"
        ? true
        : rawMastered === "false"
        ? false
        : undefined;

    const baseAttemptWhere = {
      userId,
      status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] as ("SUBMITTED" | "AUTO_SUBMITTED")[] },
    };

    const [activeMistakes, masteredMistakes, rows] = await Promise.all([
      prisma.attemptAnswer.count({
        where: {
          isCorrect: false,
          isMastered: false,
          attempt: baseAttemptWhere,
        },
      }),
      prisma.attemptAnswer.count({
        where: {
          isCorrect: false,
          isMastered: true,
          attempt: baseAttemptWhere,
        },
      }),
      prisma.attemptAnswer.findMany({
        where: {
          isCorrect: false,
          ...(masteredFilter !== undefined ? { isMastered: masteredFilter } : {}),
          attempt: baseAttemptWhere,
          ...(subjectId ? { question: { subjectId } } : {}),
        },
        orderBy: [{ isMastered: "asc" }, { updatedAt: "desc" }],
        select: {
          id: true,
          attemptId: true,
          selectedOption: true,
          isMastered: true,
          updatedAt: true,
          attempt: {
            select: {
              examId: true,
              exam: {
                select: {
                  titleBn: true,
                  titleEn: true,
                },
              },
            },
          },
          question: {
            select: {
              id: true,
              subjectId: true,
              chapterId: true,
              questionTextBn: true,
              questionTextEn: true,
              optionABn: true,
              optionAEn: true,
              optionBBn: true,
              optionBEn: true,
              optionCBn: true,
              optionCEn: true,
              optionDBn: true,
              optionDEn: true,
              correctOption: true,
              explanationBn: true,
              explanationEn: true,
              examTrapBn: true,
              examTrapEn: true,
              sourceYear: true,
              difficulty: true,
              subject: {
                select: {
                  nameBn: true,
                  nameEn: true,
                },
              },
              chapter: {
                select: {
                  nameBn: true,
                  nameEn: true,
                },
              },
            },
          },
        },
      }),
    ]);

    const subjectGroups = new Map<
      string,
      {
        subjectId: string;
        subjectNameBn: string;
        subjectNameEn: string;
        totalCount: number;
        unmasteredCount: number;
        chapters: Map<
          string,
          {
            chapterId: string | null;
            chapterNameBn: string;
            chapterNameEn: string;
            items: MistakeItemDto[];
          }
        >;
      }
    >();

    for (const row of rows) {
      const q = row.question;
      const item: MistakeItemDto = {
        answerId: row.id,
        attemptId: row.attemptId,
        examId: row.attempt.examId,
        examTitleBn: row.attempt.exam.titleBn,
        examTitleEn: row.attempt.exam.titleEn,
        questionId: q.id,
        subjectId: q.subjectId,
        subjectNameBn: q.subject.nameBn,
        subjectNameEn: q.subject.nameEn,
        chapterId: q.chapterId,
        chapterNameBn: q.chapter?.nameBn ?? null,
        chapterNameEn: q.chapter?.nameEn ?? null,
        questionTextBn: q.questionTextBn,
        questionTextEn: q.questionTextEn,
        optionABn: q.optionABn,
        optionAEn: q.optionAEn,
        optionBBn: q.optionBBn,
        optionBEn: q.optionBEn,
        optionCBn: q.optionCBn,
        optionCEn: q.optionCEn,
        optionDBn: q.optionDBn,
        optionDEn: q.optionDEn,
        selectedOption: (row.selectedOption as OptionKey | null) ?? null,
        correctOption: q.correctOption as OptionKey,
        explanationBn: q.explanationBn,
        explanationEn: q.explanationEn,
        examTrapBn: q.examTrapBn,
        examTrapEn: q.examTrapEn,
        sourceYear: q.sourceYear,
        difficulty: q.difficulty as Difficulty,
        isMastered: row.isMastered,
        updatedAt: row.updatedAt.toISOString(),
      };

      const sGroup = subjectGroups.get(q.subjectId) ?? {
        subjectId: q.subjectId,
        subjectNameBn: q.subject.nameBn,
        subjectNameEn: q.subject.nameEn,
        totalCount: 0,
        unmasteredCount: 0,
        chapters: new Map(),
      };
      sGroup.totalCount += 1;
      if (!row.isMastered) sGroup.unmasteredCount += 1;

      const chapterKey = q.chapterId ?? "__general__";
      const cGroup = sGroup.chapters.get(chapterKey) ?? {
        chapterId: q.chapterId,
        chapterNameBn: q.chapter?.nameBn ?? "সাধারণ / বিবিধ",
        chapterNameEn: q.chapter?.nameEn ?? "General / Uncategorized",
        items: [],
      };
      cGroup.items.push(item);
      sGroup.chapters.set(chapterKey, cGroup);
      subjectGroups.set(q.subjectId, sGroup);
    }

    const groups: MistakeGroupDto[] = Array.from(subjectGroups.values())
      .sort(
        (a, b) =>
          b.unmasteredCount - a.unmasteredCount ||
          a.subjectNameEn.localeCompare(b.subjectNameEn)
      )
      .map((s) => ({
        subjectId: s.subjectId,
        subjectNameBn: s.subjectNameBn,
        subjectNameEn: s.subjectNameEn,
        totalCount: s.totalCount,
        unmasteredCount: s.unmasteredCount,
        chapters: Array.from(s.chapters.values()).sort((a, b) =>
          a.chapterNameEn.localeCompare(b.chapterNameEn)
        ),
      }));

    const response: MistakesResponse = {
      totalMistakes: activeMistakes + masteredMistakes,
      activeMistakes,
      masteredMistakes,
      groups,
    };

    return NextResponse.json(response);
  } catch (err) {
    return handleApiError(err);
  }
}
