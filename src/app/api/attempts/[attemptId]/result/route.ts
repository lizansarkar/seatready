import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  decimalToNumber,
  handleApiError,
  jsonError,
  requireSession,
  toIsoString,
} from "@/lib/api-utils";
import { calculateScoreBreakdown, round2 } from "@/lib/scoring";
import type {
  AttemptResultDto,
  AttemptStatus,
  ChapterBreakdownDto,
  Difficulty,
  OptionKey,
  ReviewedQuestionDto,
  Stream,
  SubjectBreakdownDto,
} from "@/types/seatready";

export async function GET(
  _req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const session = await requireSession();
    const { attemptId } = await context.params;

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        exam: {
          select: {
            id: true,
            titleBn: true,
            titleEn: true,
            unitId: true,
            totalQuestions: true,
            durationMinutes: true,
            negativeMark: true,
            passMark: true,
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
                    correctOption: true,
                    explanationBn: true,
                    explanationEn: true,
                    examTrapBn: true,
                    examTrapEn: true,
                    sourceYear: true,
                    difficulty: true,
                    subject: {
                      select: {
                        id: true,
                        nameBn: true,
                        nameEn: true,
                        orderIndex: true,
                      },
                    },
                    chapter: {
                      select: {
                        id: true,
                        nameBn: true,
                        nameEn: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        answers: {
          select: {
            id: true,
            questionId: true,
            selectedOption: true,
            isFlagged: true,
            isCorrect: true,
            isMastered: true,
          },
        },
      },
    });

    if (!attempt) {
      return jsonError(404, "Attempt not found", "NOT_FOUND");
    }

    const isAdmin = session.user.role === "ADMIN";
    if (attempt.userId !== session.user.id && !isAdmin) {
      return jsonError(
        403,
        "You do not have permission to view this result",
        "FORBIDDEN"
      );
    }

    if (attempt.status === "IN_PROGRESS") {
      return jsonError(
        409,
        "Attempt is still in progress. Submit the exam to view results.",
        "ATTEMPT_IN_PROGRESS"
      );
    }

    const totalRankedParticipants = await prisma.attempt.count({
      where: {
        examId: attempt.examId,
        status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] },
        isRankedAttempt: true,
      },
    });

    const negativeMark = decimalToNumber(attempt.exam.negativeMark);
    const passMark = decimalToNumber(attempt.exam.passMark);
    const score = decimalToNumber(attempt.score);
    const negativeLoss = round2(attempt.wrongCount * negativeMark);
    const attemptedCount = attempt.correctCount + attempt.wrongCount;
    const accuracyPercent =
      attemptedCount > 0 ? round2((attempt.correctCount / attemptedCount) * 100) : 0;
    const maxScore = attempt.exam.examQuestions.length;

    const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

    const subjectAccum = new Map<
      string,
      {
        subjectId: string;
        nameBn: string;
        nameEn: string;
        orderIndex: number;
        total: number;
        correct: number;
        wrong: number;
        skipped: number;
      }
    >();

    const chapterAccum = new Map<
      string,
      {
        chapterId: string | null;
        subjectId: string;
        subjectNameBn: string;
        subjectNameEn: string;
        nameBn: string;
        nameEn: string;
        total: number;
        correct: number;
        wrong: number;
        skipped: number;
      }
    >();

    const questions: ReviewedQuestionDto[] = attempt.exam.examQuestions.map(
      (eq) => {
        const q = eq.question;
        const ans = answerMap.get(q.id);
        const selectedOption = (ans?.selectedOption as OptionKey | null) ?? null;
        const isCorrect =
          selectedOption === null
            ? null
            : selectedOption === q.correctOption;

        // Subject accumulation
        const sEntry = subjectAccum.get(q.subjectId) ?? {
          subjectId: q.subjectId,
          nameBn: q.subject.nameBn,
          nameEn: q.subject.nameEn,
          orderIndex: q.subject.orderIndex,
          total: 0,
          correct: 0,
          wrong: 0,
          skipped: 0,
        };
        sEntry.total += 1;
        if (isCorrect === true) sEntry.correct += 1;
        else if (isCorrect === false) sEntry.wrong += 1;
        else sEntry.skipped += 1;
        subjectAccum.set(q.subjectId, sEntry);

        // Chapter accumulation
        const chapterKey = `${q.subjectId}::${q.chapterId ?? "none"}`;
        const cEntry = chapterAccum.get(chapterKey) ?? {
          chapterId: q.chapterId,
          subjectId: q.subjectId,
          subjectNameBn: q.subject.nameBn,
          subjectNameEn: q.subject.nameEn,
          nameBn: q.chapter?.nameBn ?? "সাধারণ / বিবিধ",
          nameEn: q.chapter?.nameEn ?? "General / Uncategorized",
          total: 0,
          correct: 0,
          wrong: 0,
          skipped: 0,
        };
        cEntry.total += 1;
        if (isCorrect === true) cEntry.correct += 1;
        else if (isCorrect === false) cEntry.wrong += 1;
        else cEntry.skipped += 1;
        chapterAccum.set(chapterKey, cEntry);

        return {
          id: q.id,
          position: eq.position,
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
          sourceYear: q.sourceYear,
          difficulty: q.difficulty as Difficulty,
          correctOption: q.correctOption as OptionKey,
          explanationBn: q.explanationBn,
          explanationEn: q.explanationEn,
          examTrapBn: q.examTrapBn,
          examTrapEn: q.examTrapEn,
          selectedOption,
          isFlagged: ans?.isFlagged ?? false,
          isCorrect,
          isMastered: ans?.isMastered ?? false,
          answerId: ans?.id ?? null,
        };
      }
    );

    const subjectBreakdown: SubjectBreakdownDto[] = Array.from(
      subjectAccum.values()
    )
      .sort((a, b) => a.orderIndex - b.orderIndex || a.nameEn.localeCompare(b.nameEn))
      .map((s) => {
        const calc = calculateScoreBreakdown(
          s.correct,
          s.wrong,
          s.skipped,
          negativeMark
        );
        return {
          subjectId: s.subjectId,
          nameBn: s.nameBn,
          nameEn: s.nameEn,
          total: s.total,
          correct: s.correct,
          wrong: s.wrong,
          skipped: s.skipped,
          negativeLoss: calc.negativeLoss,
          score: calc.score,
          accuracyPercent: calc.accuracyPercent,
        };
      });

    const chapterBreakdown: ChapterBreakdownDto[] = Array.from(
      chapterAccum.values()
    )
      .sort(
        (a, b) =>
          a.subjectNameEn.localeCompare(b.subjectNameEn) ||
          a.nameEn.localeCompare(b.nameEn)
      )
      .map((c) => {
        const attempted = c.correct + c.wrong;
        return {
          chapterId: c.chapterId,
          subjectId: c.subjectId,
          subjectNameBn: c.subjectNameBn,
          subjectNameEn: c.subjectNameEn,
          nameBn: c.nameBn,
          nameEn: c.nameEn,
          total: c.total,
          correct: c.correct,
          wrong: c.wrong,
          skipped: c.skipped,
          accuracyPercent:
            attempted > 0 ? round2((c.correct / attempted) * 100) : 0,
        };
      });

    const dto: AttemptResultDto = {
      attempt: {
        id: attempt.id,
        examId: attempt.examId,
        status: attempt.status as AttemptStatus,
        startedAt: attempt.startedAt.toISOString(),
        expiresAt: attempt.expiresAt.toISOString(),
        submittedAt: toIsoString(attempt.submittedAt),
        durationSeconds: attempt.durationSeconds,
        score,
        correctCount: attempt.correctCount,
        wrongCount: attempt.wrongCount,
        skippedCount: attempt.skippedCount,
        negativeLoss,
        maxScore,
        accuracyPercent,
        passed: score >= passMark,
        isRankedAttempt: attempt.isRankedAttempt,
        rankCached: attempt.rankCached,
        totalRankedParticipants,
      },
      exam: {
        id: attempt.exam.id,
        titleBn: attempt.exam.titleBn,
        titleEn: attempt.exam.titleEn,
        unitId: attempt.exam.unitId,
        unitNameBn: attempt.exam.unit.nameBn,
        unitNameEn: attempt.exam.unit.nameEn,
        universityGroup: attempt.exam.unit.universityGroup,
        stream: attempt.exam.unit.stream as Stream,
        totalQuestions: attempt.exam.examQuestions.length,
        durationMinutes: attempt.exam.durationMinutes,
        negativeMark,
        passMark,
      },
      subjectBreakdown,
      chapterBreakdown,
      questions,
    };

    return NextResponse.json(dto);
  } catch (err) {
    return handleApiError(err);
  }
}
