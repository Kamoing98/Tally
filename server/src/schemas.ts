import { z } from "zod";
import { ACTION_CATEGORIES, RESOURCE_CATEGORIES } from "./lib/categories";

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80, "Use 80 characters or fewer."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  password: z.string().min(8, "Use at least 8 characters.").max(72, "Use 72 characters or fewer."),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "Enter your email."),
  password: z.string().min(1, "Enter your password."),
});

const oneDay = 24 * 60 * 60 * 1000;

export const actionInputSchema = z.object({
  title: z.string().trim().min(1, "Describe what you did.").max(120, "Keep it under 120 characters."),
  category: z.enum(ACTION_CATEGORIES, { errorMap: () => ({ message: "Choose a category." }) }),
  impactScore: z
    .number({ invalid_type_error: "Enter a number of 0 or more." })
    .finite("Enter a number of 0 or more.")
    .min(0, "Enter a number of 0 or more.")
    .max(100000, "That number is too large."),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date.")
    .transform((s) => new Date(`${s}T00:00:00.000Z`))
    .refine((d) => !Number.isNaN(d.getTime()), "Choose a valid date.")
    .refine((d) => d.getTime() <= Date.now() + oneDay, "The date can't be in the future."),
});
export type ActionInput = z.infer<typeof actionInputSchema>;

export const actionListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  category: z.enum(ACTION_CATEGORIES).optional(),
});

export const resourceListQuery = z.object({
  category: z.enum(RESOURCE_CATEGORIES).optional(),
  q: z.string().trim().max(100).optional(),
});

export const bookmarkBody = z.object({ resourceId: z.string().min(1).max(64) });

export const statsQuery = z.object({
  scope: z.enum(["community", "me"]).default("community"),
  weeks: z.coerce.number().int().min(1).max(26).default(8),
});
