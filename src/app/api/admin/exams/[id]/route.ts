import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import {
  ApiHttpError,
  decimalToNumber,
  handleApiError,
  jsonError,
  parseJsonBody,
  requireAdmin,
  safeRevalidateCatalog,
  toIsoString,
} from "@/lib/api-utils";
import { updateExamSchema } from "@/lib/validations/catalog";
import type {
  Difficulty,
  ExamStatus,
  OptionKey,
  Stream,
} from "@/types/seatready";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;

    const exam = await prisma.exam.findUnique({
      where: { id },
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
        examQuestions: {
          orderBy: { position: "asc" },
          include: {
            question: {
              include: {
                subject: {
                  select: { id: true, nameBn: true, nameEn: true, unitId: true },
                },
                chapter: {
                  select: { id: true, nameBn: true, nameEn: true },
                },
              },
            },
          },
        },
        _count: {
          select: { attempts: true },
        },
      },
    });

    if (!exam) {
      return jsonError(404, "Exam not found", "NOT_FOUND");
    }

    return NextResponse.json({
      exam: {
        id: exam.id,
        unitId: exam.unitId,
        titleBn: exam.titleBn,
        titleEn: exam.titleEn,
        totalQuestions: exam.totalQuestions,
        questionCount: exam.examQuestions.length,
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
          ...exam.unit,
          stream: exam.unit.stream as Stream,
        },
        questionIds: exam.examQuestions.map((eq) => eq.questionId),
        questions: exam.examQuestions.map((eq) => ({
          id: eq.question.id,
          position: eq.position,
          subjectId: eq.question.subjectId,
          chapterId: eq.question.chapterId,
          subjectNameBn: eq.question.subject.nameBn,
          subjectNameEn: eq.question.subject.nameEn,
          chapterNameBn: eq.question.chapter?.nameBn ?? null,
          chapterNameEn: eq.question.chapter?.nameEn ?? null,
          questionTextBn: eq.question.questionTextBn,
          questionTextEn: eq.question.questionTextEn,
          correctOption: eq.question.correctOption as OptionKey,
          difficulty: eq.question.difficulty as Difficulty,
          sourceYear: eq.question.sourceYear,
        })),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const data = await parseJsonBody(req, updateExamSchema);

    if (data.questionIds) {
      const uniqueIds = Array.from(new Set(data.questionIds));
      if (uniqueIds.length !== data.questionIds.length) {
        throw new ApiHttpError(
          400,
          "Duplicate questionIds are not allowed in an exam",
          "DUPLICATE_QUESTIONS"
        );
      }
    }

    const updated = await prisma.$transaction(
      async (tx) => {
        const existing = await tx.exam.findUnique({
          where: { id },
          select: { id: true, startsAt: true, endsAt: true },
        });
        if (!existing) {
          throw new ApiHttpError(404, "Exam not found", "NOT_FOUND");
        }

        const effectiveStartsAt =
          data.startsAt !== undefined
            ? data.startsAt instanceof Date
              ? data.startsAt
              : null
            : existing.startsAt;
        const effectiveEndsAt =
          data.endsAt !== undefined
            ? data.endsAt instanceof Date
              ? data.endsAt
              : null
            : existing.endsAt;

        if (
          effectiveStartsAt &&
          effectiveEndsAt &&
          effectiveEndsAt.getTime() <= effectiveStartsAt.getTime()
        ) {
          throw new ApiHttpError(
            400,
            "endsAt must be after startsAt",
            "INVALID_DATE_RANGE"
          );
        }

        const updateData: Prisma.ExamUpdateInput = {};
        if (data.unitId !== undefined) {
          updateData.unit = { connect: { id: data.unitId } };
        }
        if (data.titleBn !== undefined) updateData.titleBn = data.titleBn;
        if (data.titleEn !== undefined) updateData.titleEn = data.titleEn;
        if (data.totalQuestions !== undefined) {
          updateData.totalQuestions = data.totalQuestions;
        }
        if (data.durationMinutes !== undefined) {
          updateData.durationMinutes = data.durationMinutes;
        }
        if (data.negativeMark !== undefined) {
          updateData.negativeMark = new Prisma.Decimal(
            data.negativeMark.toFixed(2)
          );
        }
        if (data.passMark !== undefined) {
          updateData.passMark = new Prisma.Decimal(data.passMark.toFixed(2));
        }
        if (data.isFree !== undefined) updateData.isFree = data.isFree;
        if (data.startsAt !== undefined) {
          updateData.startsAt =
            data.startsAt instanceof Date ? data.startsAt : null;
        }
        if (data.endsAt !== undefined) {
          updateData.endsAt = data.endsAt instanceof Date ? data.endsAt : null;
        }
        if (data.status !== undefined) updateData.status = data.status;

        if (data.questionIds !== undefined) {
          if (data.questionIds.length > 0) {
            const count = await tx.question.count({
              where: { id: { in: data.questionIds } },
            });
            if (count !== data.questionIds.length) {
              throw new ApiHttpError(
                400,
                "One or more questionIds do not exist",
                "INVALID_QUESTIONS"
              );
            }
          }

          await tx.examQuestion.deleteMany({ where: { examId: id } });
          if (data.questionIds.length > 0) {
            await tx.examQuestion.createMany({
              data: data.questionIds.map((questionId, index) => ({
                examId: id,
                questionId,
                position: index + 1,
              })),
            });
          }
        }

        const exam = await tx.exam.update({
          where: { id },
          data: updateData,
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
            _count: {
              select: { examQuestions: true },
            },
          },
        });

        return exam;
      },
      { maxWait: 5000, timeout: 15000 }
    );

    safeRevalidateCatalog();

    return NextResponse.json({
      exam: {
        id: updated.id,
        unitId: updated.unitId,
        titleBn: updated.titleBn,
        titleEn: updated.titleEn,
        totalQuestions: updated.totalQuestions,
        questionCount: updated._count.examQuestions,
        durationMinutes: updated.durationMinutes,
        negativeMark: decimalToNumber(updated.negativeMark),
        passMark: decimalToNumber(updated.passMark),
        isFree: updated.isFree,
        startsAt: toIsoString(updated.startsAt),
        endsAt: toIsoString(updated.endsAt),
        status: updated.status as ExamStatus,
        createdAt: updated.createdAt.toISOString(),
        unit: {
          ...updated.unit,
          stream: updated.unit.stream as Stream,
        },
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

    await prisma.exam.delete({ where: { id } });
    safeRevalidateCatalog();

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
