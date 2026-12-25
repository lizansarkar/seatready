import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import {
  ApiHttpError,
  decimalToNumber,
  handleApiError,
  parseJsonBody,
  requireAdmin,
  safeRevalidateCatalog,
  toIsoString,
} from "@/lib/api-utils";
import { createExamSchema, examStatusSchema } from "@/lib/validations/catalog";
import type { ExamStatus, ExamSummaryDto, Stream } from "@/types/seatready";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const unitId = searchParams.get("unitId")?.trim();
    const rawStatus = searchParams.get("status");
    const parsedStatus = rawStatus
      ? examStatusSchema.safeParse(rawStatus.toUpperCase())
      : null;

    const exams = await prisma.exam.findMany({
      where: {
        ...(unitId ? { unitId } : {}),
        ...(parsedStatus && parsedStatus.success
          ? { status: parsedStatus.data }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        unitId: true,
        titleBn: true,
        titleEn: true,
        totalQuestions: true,
        durationMinutes: true,
        negativeMark: true,
        passMark: true,
        isFree: true,
        startsAt: true,
        endsAt: true,
        status: true,
        createdAt: true,
        unit: {
          select: {
            id: true,
            slug: true,
            nameBn: true,
            nameEn: true,
            universityGroup: true,
            stream: true,
          },
        },
        _count: {
          select: {
            examQuestions: true,
            attempts: true,
          },
        },
      },
    });

    const result: ExamSummaryDto[] = exams.map((exam) => ({
      id: exam.id,
      unitId: exam.unitId,
      titleBn: exam.titleBn,
      titleEn: exam.titleEn,
      totalQuestions: exam.totalQuestions,
      questionCount: exam._count.examQuestions,
      durationMinutes: exam.durationMinutes,
      negativeMark: decimalToNumber(exam.negativeMark),
      passMark: decimalToNumber(exam.passMark),
      isFree: exam.isFree,
      startsAt: toIsoString(exam.startsAt),
      endsAt: toIsoString(exam.endsAt),
      status: exam.status as ExamStatus,
      createdAt: exam.createdAt.toISOString(),
      attemptCount: exam._count.attempts,
      unit: {
        id: exam.unit.id,
        slug: exam.unit.slug,
        nameBn: exam.unit.nameBn,
        nameEn: exam.unit.nameEn,
        universityGroup: exam.unit.universityGroup,
        stream: exam.unit.stream as Stream,
      },
    }));

    return NextResponse.json({ exams: result });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const data = await parseJsonBody(req, createExamSchema);

    const uniqueQuestionIds = data.questionIds
      ? Array.from(new Set(data.questionIds))
      : undefined;

    if (
      data.questionIds &&
      uniqueQuestionIds &&
      uniqueQuestionIds.length !== data.questionIds.length
    ) {
      throw new ApiHttpError(
        400,
        "Duplicate questionIds are not allowed in an exam",
        "DUPLICATE_QUESTIONS"
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const unitExists = await tx.unit.findUnique({
        where: { id: data.unitId },
        select: { id: true },
      });
      if (!unitExists) {
        throw new ApiHttpError(400, "Referenced unit does not exist", "INVALID_UNIT");
      }

      if (uniqueQuestionIds && uniqueQuestionIds.length > 0) {
        const existingCount = await tx.question.count({
          where: { id: { in: uniqueQuestionIds } },
        });
        if (existingCount !== uniqueQuestionIds.length) {
          throw new ApiHttpError(
            400,
            "One or more questionIds do not exist",
            "INVALID_QUESTIONS"
          );
        }
      }

      const exam = await tx.exam.create({
        data: {
          unitId: data.unitId,
          titleBn: data.titleBn,
          titleEn: data.titleEn,
          totalQuestions: data.totalQuestions,
          durationMinutes: data.durationMinutes,
          negativeMark: new Prisma.Decimal(data.negativeMark.toFixed(2)),
          passMark: new Prisma.Decimal(data.passMark.toFixed(2)),
          isFree: data.isFree,
          startsAt: data.startsAt instanceof Date ? data.startsAt : null,
          endsAt: data.endsAt instanceof Date ? data.endsAt : null,
          status: data.status,
        },
        include: {
          unit: {
            select: {
              id: true,
              slug: true,
              nameBn: true,
              nameEn: true,
              universityGroup: true,
              stream: true,
            },
          },
        },
      });

      if (uniqueQuestionIds && uniqueQuestionIds.length > 0) {
        await tx.examQuestion.createMany({
          data: uniqueQuestionIds.map((questionId, index) => ({
            examId: exam.id,
            questionId,
            position: index + 1,
          })),
        });
      }

      return { exam, questionCount: uniqueQuestionIds?.length ?? 0 };
    });

    safeRevalidateCatalog();

    return NextResponse.json(
      {
        exam: {
          id: created.exam.id,
          unitId: created.exam.unitId,
          titleBn: created.exam.titleBn,
          titleEn: created.exam.titleEn,
          totalQuestions: created.exam.totalQuestions,
          questionCount: created.questionCount,
          durationMinutes: created.exam.durationMinutes,
          negativeMark: decimalToNumber(created.exam.negativeMark),
          passMark: decimalToNumber(created.exam.passMark),
          isFree: created.exam.isFree,
          startsAt: toIsoString(created.exam.startsAt),
          endsAt: toIsoString(created.exam.endsAt),
          status: created.exam.status as ExamStatus,
          createdAt: created.exam.createdAt.toISOString(),
          unit: {
            ...created.exam.unit,
            stream: created.exam.unit.stream as Stream,
          },
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
