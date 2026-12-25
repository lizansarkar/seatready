import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import { ApiHttpError } from "@/lib/api-utils";
import type { Language, OptionKey } from "@/types/seatready";

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 15;

interface RateLimitBucket {
  timestamps: number[];
}

const rateLimitStore = new Map<string, RateLimitBucket>();

export function checkAiRateLimit(userId: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  // Opportunistic cleanup when map grows large
  if (rateLimitStore.size > 2000) {
    for (const [key, bucket] of rateLimitStore.entries()) {
      const kept = bucket.timestamps.filter((ts) => ts > windowStart);
      if (kept.length === 0) {
        rateLimitStore.delete(key);
      } else {
        bucket.timestamps = kept;
      }
    }
  }

  const bucket = rateLimitStore.get(userId) ?? { timestamps: [] };
  const recent = bucket.timestamps.filter((ts) => ts > windowStart);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000)
    );
    rateLimitStore.set(userId, { timestamps: recent });
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  rateLimitStore.set(userId, { timestamps: recent });
  return { allowed: true, retryAfterSeconds: 0 };
}

const geminiStructuredSchema = z.object({
  explanation: z.string().min(1),
  shortcut: z.string().nullable().optional(),
  examTrapWarning: z.string().nullable().optional(),
});

export interface GenerateExplanationParams {
  language: Language;
  subjectName: string;
  chapterName: string | null;
  questionText: string;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  selectedOption: OptionKey | null;
  referenceExplanation: string | null;
  referenceExamTrap: string | null;
  userQuery?: string;
}

export interface GeneratedExplanation {
  explanation: string;
  shortcut: string | null;
  examTrapWarning: string | null;
  model: string;
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export async function generateQuestionExplanation(
  params: GenerateExplanationParams
): Promise<GeneratedExplanation> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiHttpError(
      503,
      "AI Tutor is not configured yet (missing GEMINI_API_KEY).",
      "AI_NOT_CONFIGURED"
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const ai = new GoogleGenAI({ apiKey });

  const targetLang =
    params.language === "BN"
      ? "Bangla (বাংলা — clear, standard academic Bangla suitable for Bangladeshi university admission students)"
      : "English (clear, concise academic English)";

  const systemInstruction = [
    "You are SeatReady AI Tutor, an expert mentor for Bangladesh public university admission exams (GST, DU, RU, CU, JU, HSTU, BUP).",
    `Respond strictly in ${targetLang}.`,
    "Return valid JSON matching the requested schema with three keys:",
    "- explanation: step-by-step concept clarity explaining why the correct option is right and why the student's wrong pick (if any) is incorrect.",
    "- shortcut: a fast MCQ shortcut, mnemonic, or elimination trick for timed exams (or empty string if none applies).",
    "- examTrapWarning: common admission exam trap or tricky wording to watch out for (or empty string if none applies).",
    "Keep it accurate, focused, exam-oriented, and concise.",
  ].join("\n");

  const promptLines = [
    `Subject: ${params.subjectName}`,
    params.chapterName ? `Chapter: ${params.chapterName}` : null,
    `Question: ${params.questionText}`,
    `Options:`,
    `A) ${params.options.A}`,
    `B) ${params.options.B}`,
    `C) ${params.options.C}`,
    `D) ${params.options.D}`,
    `Correct Option: ${params.correctOption}`,
    `Student Selected: ${params.selectedOption ?? "Skipped (no option selected)"}`,
    params.referenceExplanation
      ? `Editorial Reference Explanation: ${params.referenceExplanation}`
      : null,
    params.referenceExamTrap
      ? `Editorial Reference Exam Trap: ${params.referenceExamTrap}`
      : null,
    params.userQuery
      ? `Student Follow-up Question: ${params.userQuery}`
      : null,
  ].filter(Boolean);

  const response = await ai.models.generateContent({
    model,
    contents: promptLines.join("\n"),
    config: {
      systemInstruction,
      temperature: 0.3,
      maxOutputTokens: 1024,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          explanation: { type: Type.STRING },
          shortcut: { type: Type.STRING },
          examTrapWarning: { type: Type.STRING },
        },
        required: ["explanation"],
      },
    },
  });

  const rawText = (response.text ?? "").trim();
  if (!rawText) {
    throw new ApiHttpError(
      502,
      "AI Tutor returned an empty response. Please try again.",
      "AI_EMPTY_RESPONSE"
    );
  }

  try {
    const parsedJson = JSON.parse(stripJsonFences(rawText));
    const parsed = geminiStructuredSchema.safeParse(parsedJson);
    if (parsed.success) {
      const shortcut = parsed.data.shortcut?.trim() || null;
      const examTrapWarning = parsed.data.examTrapWarning?.trim() || null;
      return {
        explanation: parsed.data.explanation.trim(),
        shortcut,
        examTrapWarning,
        model,
      };
    }
  } catch {
    // Fall back to plain text response below
  }

  return {
    explanation: rawText,
    shortcut: null,
    examTrapWarning: null,
    model,
  };
}
