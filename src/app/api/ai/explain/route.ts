import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  handleApiError,
  jsonError,
  parseJsonBody,
  requireSession,
} from "@/lib/api-utils";
import { AI_LIMITS, consumeAiQuota } from "@/lib/ai-quota";
import {
  checkAiRateLimit,
  generateQuestionExplanation,
} from "@/lib/gemini";
import { hasValidSubscription } from "@/lib/scoring";
import { aiExplainSchema } from "@/lib/validations/exam";
import { pickLocalized, type AiExplainResponse, type OptionKey } from "@/types/seatready";

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    const userId = session.user.id;
    const isAdmin = session.user.role === "ADMIN";

    // Paid-only AI explanation gate: never burn Gemini tokens for unpaid users
    if (!isAdmin) {
      const hasSub = await hasValidSubscription(userId);
      if (!hasSub) {
        return jsonError(
          403,
          "AI explanations are a paid feature. Upgrade to the ৳99/month Pro pass to unlock.",
          "SUBSCRIPTION_REQUIRED"
        );
      }
    }

    const rate = checkAiRateLimit(`explain:${userId}`);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many AI requests. Please wait ${rate.retryAfterSeconds}s and try again.`,
          code: "RATE_LIMITED",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    // Fail fast if GEMINI_API_KEY is missing so we don't consume daily quota or hit DB
    if (!process.env.GEMINI_API_KEY?.trim()) {
      return jsonError(
        503,
        "AI Tutor is not configured yet (missing GEMINI_API_KEY).",
        "AI_NOT_CONFIGURED"
      );
    }

    // Enforce persistent daily AI Tutor cap (Pro: 30/day, Admin: 100/day + global circuit breaker)
    const explainLimit = isAdmin ? AI_LIMITS.explainAdminDaily : AI_LIMITS.explainProDaily;
    const quota = await consumeAiQuota(`explain:user:${userId}`, explainLimit);
    if (!quota.allowed) {
      const msg =
        quota.reason === "GLOBAL_LIMIT"
          ? "AI Tutor has reached today's system capacity. Please try again tomorrow."
          : `You have reached today's fair-use limit of ${explainLimit} AI explanations. Please try again tomorrow.`;
      return NextResponse.json(
        {
          error: msg,
          code: quota.reason === "GLOBAL_LIMIT" ? "GLOBAL_LIMIT_REACHED" : "DAILY_LIMIT_REACHED",
          limit: explainLimit,
        },
        {
          status: 429,
          headers: {
            "X-AI-Remaining": "0",
            "X-AI-Limit": String(explainLimit),
          },
        }
      );
    }

    const data = await parseJsonBody(req, aiExplainSchema);

    const attempt = await prisma.attempt.findUnique({
      where: { id: data.attemptId },
      select: {
        id: true,
        userId: true,
        examId: true,
        status: true,
      },
    });

    if (!attempt) {
      return jsonError(404, "Attempt not found", "NOT_FOUND");
    }

    if (attempt.userId !== userId && !isAdmin) {
      return jsonError(
        403,
        "You do not have permission to access AI explanations for this attempt",
        "FORBIDDEN"
      );
    }

    if (attempt.status === "IN_PROGRESS") {
      return jsonError(
        409,
        "AI explanations are only available after submitting the exam",
        "ATTEMPT_IN_PROGRESS"
      );
    }

    const [examQuestion, attemptAnswer] = await Promise.all([
      prisma.examQuestion.findUnique({
        where: {
          examId_questionId: {
            examId: attempt.examId,
            questionId: data.questionId,
          },
        },
        select: {
          question: {
            select: {
              id: true,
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
              subject: {
                select: { nameBn: true, nameEn: true },
              },
              chapter: {
                select: { nameBn: true, nameEn: true },
              },
            },
          },
        },
      }),
      prisma.attemptAnswer.findUnique({
        where: {
          attemptId_questionId: {
            attemptId: attempt.id,
            questionId: data.questionId,
          },
        },
        select: { selectedOption: true },
      }),
    ]);

    if (!examQuestion) {
      return jsonError(
        404,
        "Question does not belong to this attempt's exam",
        "QUESTION_NOT_IN_EXAM"
      );
    }

    const q = examQuestion.question;
    const lang = data.language;

    const generated = await generateQuestionExplanation({
      language: lang,
      subjectName: pickLocalized(lang, q.subject.nameBn, q.subject.nameEn),
      chapterName: q.chapter
        ? pickLocalized(lang, q.chapter.nameBn, q.chapter.nameEn)
        : null,
      questionText: pickLocalized(lang, q.questionTextBn, q.questionTextEn),
      options: {
        A: pickLocalized(lang, q.optionABn, q.optionAEn),
        B: pickLocalized(lang, q.optionBBn, q.optionBEn),
        C: pickLocalized(lang, q.optionCBn, q.optionCEn),
        D: pickLocalized(lang, q.optionDBn, q.optionDEn),
      },
      correctOption: q.correctOption as OptionKey,
      selectedOption: (attemptAnswer?.selectedOption as OptionKey | null) ?? null,
      referenceExplanation:
        pickLocalized(lang, q.explanationBn, q.explanationEn) || null,
      referenceExamTrap:
        pickLocalized(lang, q.examTrapBn, q.examTrapEn) || null,
      userQuery: data.userQuery,
    });

    const response: AiExplainResponse = {
      questionId: q.id,
      language: lang,
      explanation: generated.explanation,
      shortcut: generated.shortcut,
      examTrapWarning: generated.examTrapWarning,
      model: generated.model,
    };

    return NextResponse.json(response, {
      headers: {
        "X-AI-Remaining": String(quota.remaining),
        "X-AI-Limit": String(explainLimit),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
