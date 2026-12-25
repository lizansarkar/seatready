import { z } from "zod";

export const streamSchema = z.enum(["SCIENCE", "COMMERCE", "ARTS", "ALL"]);
export const difficultySchema = z.enum(["EASY", "MEDIUM", "HARD"]);
export const optionKeySchema = z.enum(["A", "B", "C", "D"]);
export const examStatusSchema = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);

const nullableStringSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : null));

const nullableDateStringSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((val) => {
    if (!val) return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? "INVALID_DATE" : d;
  })
  .refine((val) => val !== "INVALID_DATE", {
    message: "Invalid ISO datetime string",
  });

// ============================================================================
// Units
// ============================================================================

export const createUnitSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  nameBn: z.string().trim().min(1).max(160),
  nameEn: z.string().trim().min(1).max(160),
  universityGroup: z.string().trim().min(1).max(40),
  stream: streamSchema,
});

export const updateUnitSchema = createUnitSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required to update" }
);

// ============================================================================
// Subjects
// ============================================================================

export const createSubjectSchema = z.object({
  unitId: z.string().trim().min(1),
  nameBn: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().min(1).max(120),
  orderIndex: z.coerce.number().int().min(0).max(999).default(0),
});

export const updateSubjectSchema = createSubjectSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required to update" }
);

// ============================================================================
// Chapters
// ============================================================================

export const createChapterSchema = z.object({
  subjectId: z.string().trim().min(1),
  nameBn: z.string().trim().min(1).max(160),
  nameEn: z.string().trim().min(1).max(160),
});

export const updateChapterSchema = createChapterSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required to update" }
);

// ============================================================================
// Exams
// ============================================================================

const examBaseFields = {
  unitId: z.string().trim().min(1),
  titleBn: z.string().trim().min(1).max(200),
  titleEn: z.string().trim().min(1).max(200),
  totalQuestions: z.coerce.number().int().min(1).max(500).default(100),
  durationMinutes: z.coerce.number().int().min(1).max(360).default(60),
  negativeMark: z.coerce.number().min(0).max(5).default(0.25),
  passMark: z.coerce.number().min(0).max(500).default(30),
  isFree: z.boolean().default(true),
  startsAt: nullableDateStringSchema,
  endsAt: nullableDateStringSchema,
  status: examStatusSchema.default("DRAFT"),
  questionIds: z.array(z.string().trim().min(1)).max(500).optional(),
};

export const createExamSchema = z
  .object(examBaseFields)
  .refine(
    (data) => {
      if (data.startsAt instanceof Date && data.endsAt instanceof Date) {
        return data.endsAt.getTime() > data.startsAt.getTime();
      }
      return true;
    },
    { message: "endsAt must be after startsAt", path: ["endsAt"] }
  );

export const updateExamSchema = z
  .object(examBaseFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update",
  })
  .refine(
    (data) => {
      if (data.startsAt instanceof Date && data.endsAt instanceof Date) {
        return data.endsAt.getTime() > data.startsAt.getTime();
      }
      return true;
    },
    { message: "endsAt must be after startsAt", path: ["endsAt"] }
  );

export const examQuestionsSchema = z.object({
  questionIds: z.array(z.string().trim().min(1)).max(500),
});

// ============================================================================
// Questions & Bulk Upload
// ============================================================================

export const questionBaseSchema = z.object({
  subjectId: z.string().trim().min(1),
  chapterId: nullableStringSchema,
  questionTextBn: z.string().trim().min(1),
  questionTextEn: nullableStringSchema,
  optionABn: z.string().trim().min(1),
  optionAEn: nullableStringSchema,
  optionBBn: z.string().trim().min(1),
  optionBEn: nullableStringSchema,
  optionCBn: z.string().trim().min(1),
  optionCEn: nullableStringSchema,
  optionDBn: z.string().trim().min(1),
  optionDEn: nullableStringSchema,
  correctOption: optionKeySchema,
  explanationBn: nullableStringSchema,
  explanationEn: nullableStringSchema,
  examTrapBn: nullableStringSchema,
  examTrapEn: nullableStringSchema,
  sourceYear: nullableStringSchema,
  difficulty: difficultySchema.default("MEDIUM"),
});

export const createQuestionSchema = questionBaseSchema;

export const updateQuestionSchema = questionBaseSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required to update" }
);

export const bulkQuestionItemSchema = questionBaseSchema;

const bulkArraySchema = z
  .array(bulkQuestionItemSchema)
  .min(1, "Provide at least one question")
  .max(1000, "Maximum 1000 questions per bulk upload");

export const bulkQuestionsSchema = z
  .union([
    bulkArraySchema,
    z.object({
      questions: bulkArraySchema,
    }),
  ])
  .transform((payload) => (Array.isArray(payload) ? payload : payload.questions));
