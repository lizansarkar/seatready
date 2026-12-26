import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  decimalToNumber,
  handleApiError,
  jsonError,
  requireSession,
} from "@/lib/api-utils";
import {
  TIMER_GRACE_MS,
  submitAttemptTransactional,
} from "@/lib/scoring";
import { canUserOpenExam } from "@/lib/payments";
import type {
  ActiveAttemptQuestionDto,
  AttemptStatus,
  Difficulty,
  OptionKey,
  SavedAnswerState,
  StartExamResponse,
  Stream,
} from "@/types/seatready";

export async function POST(
  _req: Request,
  context: { params: Promise<{ examId: string }> }
) {
  try {
    const session = await requireSession();
    const { examId } = await context.params;
    const userId = session.user.id;
    const isAdmin = session.user.role === "ADMIN";

    // Run exam payload, active attempt check, and subscription check IN PARALLEL
    // (cuts Neon DB round-trip latency by ~2–3×!)
    const [exam, existingAttempt, hasSub] = await Promise.all([
      prisma.exam.findFirst({
        where: {
          id: examId,
          ...(isAdmin ? {} : { status: "PUBLISHED" }),
        },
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
          unit: {
            select: {
              nameBn: true,
              nameEn: true,
              universityGroup: true,
              stream: true,
            },
          },
          examQuestions: {
            orderBy: { position: "asc" },
            select: {
              position: true,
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
          },
        },
      }),
      prisma.attempt.findFirst({
        where: {
          userId,
          examId,
          status: "IN_PROGRESS",
        },
        orderBy: { startedAt: "desc" },
        select: {
          id: true,
          status: true,
          startedAt: true,
          expiresAt: true,
          pausedAt: true,
          answers: {
            select: {
              questionId: true,
              selectedOption: true,
              isFlagged: true,
              updatedAt: true,
            },
          },
        },
      }),
      isAdmin ? Promise.resolve(true) : canUserOpenExam(userId, session.user.role, false),
    ]);

    if (!exam) {
      return jsonError(404, "Exam not found", "NOT_FOUND");
    }

    if (exam.examQuestions.length === 0) {
      return jsonError(
        400,
        "This exam does not have any questions configured yet",
        "EMPTY_EXAM"
      );
    }

    // Strict stream isolation: block students from starting exams outside their own stream
    if (
      !isAdmin &&
      exam.unit.stream !== "ALL" &&
      exam.unit.stream !== session.user.stream
    ) {
      return jsonError(
        403,
        "This exam belongs to a different academic stream.",
        "STREAM_MISMATCH"
      );
    }

    if (!exam.isFree && !hasSub) {
      return jsonError(
        403,
        "Active subscription required",
        "SUBSCRIPTION_REQUIRED"
      );
    }

    const now = new Date();

    let attemptId: string;
    let status: AttemptStatus;
    let startedAt: Date;
    let expiresAt: Date;
    let pausedAt: Date | null = null;
    let resumed = false;
    let savedAnswers: SavedAnswerState[] = [];

    if (
      existingAttempt &&
      (existingAttempt.pausedAt !== null ||
        now.getTime() <= existingAttempt.expiresAt.getTime() + TIMER_GRACE_MS)
    ) {
      attemptId = existingAttempt.id;
      status = existingAttempt.status as AttemptStatus;
      startedAt = existingAttempt.startedAt;
      expiresAt = existingAttempt.expiresAt;
      pausedAt = existingAttempt.pausedAt;
      resumed = true;
      savedAnswers = existingAttempt.answers.map((ans) => ({
        questionId: ans.questionId,
        selectedOption: (ans.selectedOption as OptionKey | null) ?? null,
        isFlagged: ans.isFlagged,
        updatedAt: ans.updatedAt.toISOString(),
      }));
    } else {
      if (existingAttempt) {
        await submitAttemptTransactional(existingAttempt.id, {
          userId,
          isAdmin,
          submittedAt: now,
        });
      }

      const freshStartedAt = new Date();
      const freshExpiresAt = new Date(
        freshStartedAt.getTime() + exam.durationMinutes * 60_000
      );

      const created = await prisma.attempt.create({
        data: {
          userId,
          examId: exam.id,
          startedAt: freshStartedAt,
          expiresAt: freshExpiresAt,
          status: "IN_PROGRESS",
          skippedCount: exam.examQuestions.length,
        },
        select: {
          id: true,
          status: true,
          startedAt: true,
          expiresAt: true,
        },
      });

      attemptId = created.id;
      status = created.status as AttemptStatus;
      startedAt = created.startedAt;
      expiresAt = created.expiresAt;
      resumed = false;
      savedAnswers = [];
    }

    const questions: ActiveAttemptQuestionDto[] = exam.examQuestions.map(
      (eq) => ({
        id: eq.question.id,
        position: eq.position,
        subjectId: eq.question.subjectId,
        subjectNameBn: eq.question.subject.nameBn,
        subjectNameEn: eq.question.subject.nameEn,
        chapterId: eq.question.chapterId,
        chapterNameBn: eq.question.chapter?.nameBn ?? null,
        chapterNameEn: eq.question.chapter?.nameEn ?? null,
        questionTextBn: eq.question.questionTextBn,
        questionTextEn: eq.question.questionTextEn,
        optionABn: eq.question.optionABn,
        optionAEn: eq.question.optionAEn,
        optionBBn: eq.question.optionBBn,
        optionBEn: eq.question.optionBEn,
        optionCBn: eq.question.optionCBn,
        optionCEn: eq.question.optionCEn,
        optionDBn: eq.question.optionDBn,
        optionDEn: eq.question.optionDEn,
        sourceYear: eq.question.sourceYear,
        difficulty: eq.question.difficulty as Difficulty,
      })
    );

    const response: StartExamResponse = {
      attemptId,
      resumed,
      status,
      startedAt: startedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      pausedAt: pausedAt ? pausedAt.toISOString() : null,
      serverNow: new Date().toISOString(),
      exam: {
        id: exam.id,
        unitId: exam.unitId,
        titleBn: exam.titleBn,
        titleEn: exam.titleEn,
        unitNameBn: exam.unit.nameBn,
        unitNameEn: exam.unit.nameEn,
        universityGroup: exam.unit.universityGroup,
        stream: exam.unit.stream as Stream,
        totalQuestions: exam.examQuestions.length,
        durationMinutes: exam.durationMinutes,
        negativeMark: decimalToNumber(exam.negativeMark),
        passMark: decimalToNumber(exam.passMark),
        isFree: exam.isFree,
      },
      questions,
      savedAnswers,
    };

    return NextResponse.json(response, { status: resumed ? 200 : 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
