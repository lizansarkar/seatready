import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import {
  ApiHttpError,
  handleApiError,
  parseJsonBody,
  requireAdmin,
  safeRevalidateCatalog,
} from "@/lib/api-utils";
import {
  createQuestionSchema,
  difficultySchema,
} from "@/lib/validations/catalog";
import type { AdminQuestionDto, Difficulty, OptionKey } from "@/types/seatready";

function mapQuestionToAdminDto(q: {
  id: string;
  subjectId: string;
  chapterId: string | null;
  questionTextBn: string;
  questionTextEn: string | null;
  optionABn: string;
  optionAEn: string | null;
  optionBBn: string;
  optionBEn: string | null;
  optionCBn: string;
  optionCEn: string | null;
  optionDBn: string;
  optionDEn: string | null;
  correctOption: string;
  explanationBn: string | null;
  explanationEn: string | null;
  examTrapBn: string | null;
  examTrapEn: string | null;
  sourceYear: string | null;
  difficulty: string;
  createdAt: Date;
  subject: {
    nameBn: string;
    nameEn: string;
    unitId: string;
    unit: { nameEn: string };
  };
  chapter: { nameBn: string; nameEn: string } | null;
}): AdminQuestionDto {
  return {
    id: q.id,
    subjectId: q.subjectId,
    chapterId: q.chapterId,
    subjectNameBn: q.subject.nameBn,
    subjectNameEn: q.subject.nameEn,
    chapterNameBn: q.chapter?.nameBn ?? null,
    chapterNameEn: q.chapter?.nameEn ?? null,
    unitId: q.subject.unitId,
    unitNameEn: q.subject.unit.nameEn,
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
    correctOption: q.correctOption as OptionKey,
    explanationBn: q.explanationBn,
    explanationEn: q.explanationEn,
    examTrapBn: q.examTrapBn,
    examTrapEn: q.examTrapEn,
    sourceYear: q.sourceYear,
    difficulty: q.difficulty as Difficulty,
    createdAt: q.createdAt.toISOString(),
  };
}

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get("subjectId")?.trim();
    const chapterId = searchParams.get("chapterId")?.trim();
    const unitId = searchParams.get("unitId")?.trim();
    const query = searchParams.get("q")?.trim();
    const rawDifficulty = searchParams.get("difficulty");
    const parsedDifficulty = rawDifficulty
      ? difficultySchema.safeParse(rawDifficulty.toUpperCase())
      : null;

    const rawPage = Number(searchParams.get("page") ?? "1");
    const rawLimit = Number(searchParams.get("limit") ?? "50");
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1 && rawLimit <= 200
        ? Math.floor(rawLimit)
        : 50;

    const where: Prisma.QuestionWhereInput = {
      ...(subjectId ? { subjectId } : {}),
      ...(chapterId ? { chapterId } : {}),
      ...(unitId ? { subject: { unitId } } : {}),
      ...(parsedDifficulty && parsedDifficulty.success
        ? { difficulty: parsedDifficulty.data }
        : {}),
      ...(query
        ? {
            OR: [
              { questionTextBn: { contains: query, mode: "insensitive" } },
              { questionTextEn: { contains: query, mode: "insensitive" } },
              { sourceYear: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.question.count({ where }),
      prisma.question.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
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
      }),
    ]);

    return NextResponse.json({
      questions: rows.map(mapQuestionToAdminDto),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const data = await parseJsonBody(req, createQuestionSchema);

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

    if (data.chapterId) {
      const chapter = await prisma.chapter.findFirst({
        where: { id: data.chapterId, subjectId: data.subjectId },
        select: { id: true },
      });
      if (!chapter) {
        throw new ApiHttpError(
          400,
          "Referenced chapter does not belong to the selected subject",
          "INVALID_CHAPTER"
        );
      }
    }

    const created = await prisma.question.create({
      data: {
        subjectId: data.subjectId,
        chapterId: data.chapterId ?? null,
        questionTextBn: data.questionTextBn,
        questionTextEn: data.questionTextEn ?? null,
        optionABn: data.optionABn,
        optionAEn: data.optionAEn ?? null,
        optionBBn: data.optionBBn,
        optionBEn: data.optionBEn ?? null,
        optionCBn: data.optionCBn,
        optionCEn: data.optionCEn ?? null,
        optionDBn: data.optionDBn,
        optionDEn: data.optionDEn ?? null,
        correctOption: data.correctOption,
        explanationBn: data.explanationBn ?? null,
        explanationEn: data.explanationEn ?? null,
        examTrapBn: data.examTrapBn ?? null,
        examTrapEn: data.examTrapEn ?? null,
        sourceYear: data.sourceYear ?? null,
        difficulty: data.difficulty,
      },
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

    return NextResponse.json(
      { question: mapQuestionToAdminDto(created) },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
