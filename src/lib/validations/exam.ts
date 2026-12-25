import { z } from "zod";
import { languageSchema } from "@/lib/validations/auth";
import { optionKeySchema } from "@/lib/validations/catalog";

export const answerPatchItemSchema = z.object({
  questionId: z.string().trim().min(1),
  selectedOption: optionKeySchema.nullable(),
  isFlagged: z.boolean().optional(),
});

export const saveAnswersSchema = z.object({
  answers: z
    .array(answerPatchItemSchema)
    .min(1, "At least one answer item is required")
    .max(250, "Too many answers in a single batch"),
});

export const aiExplainSchema = z.object({
  questionId: z.string().trim().min(1),
  attemptId: z.string().trim().min(1),
  userQuery: z
    .string()
    .trim()
    .max(500, "Follow-up query must be 500 characters or fewer")
    .optional(),
  language: languageSchema,
});

export const toggleMistakeSchema = z.object({
  isMastered: z.boolean(),
});

export type SaveAnswersInput = z.infer<typeof saveAnswersSchema>;
export type AiExplainInput = z.infer<typeof aiExplainSchema>;
export type ToggleMistakeInput = z.infer<typeof toggleMistakeSchema>;
