import { z } from "zod";

export const studentStreamSchema = z.enum(["SCIENCE", "COMMERCE", "ARTS"]);
export const languageSchema = z.enum(["BN", "EN"]);

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined))
    .refine(
      (val) => val === undefined || /^(?:\+?880|0)?1[3-9]\d{8}$/.test(val),
      "Please enter a valid Bangladesh mobile number"
    ),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters"),
  stream: studentStreamSchema.default("COMMERCE"),
  preferredLanguage: languageSchema.default("BN"),
});

export const preferencesSchema = z
  .object({
    preferredLanguage: languageSchema.optional(),
    stream: studentStreamSchema.optional(),
  })
  .refine(
    (data) => data.preferredLanguage !== undefined || data.stream !== undefined,
    { message: "Provide preferredLanguage or stream to update" }
  );

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type PreferencesInput = z.infer<typeof preferencesSchema>;
