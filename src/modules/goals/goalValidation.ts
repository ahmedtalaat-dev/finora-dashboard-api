import { z } from "zod";

export const createGoalSchema = z.object({
  title: z.string().trim().min(1).max(120),
  targetAmount: z.number().finite().positive().max(1_000_000_000),
  initialAmount: z
    .number()
    .finite()
    .min(0)
    .max(1_000_000_000)
    .optional()
    .default(0),
  targetDate: z
    .string()
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid targetDate"),
  category: z.string().trim().min(1).max(60).optional().default("Savings"),
  priority: z.enum(["low", "medium", "high"]).optional().default("medium"),
  description: z.string().trim().max(500).optional().default(""),
});

export const updateGoalSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  targetAmount: z.number().finite().positive().max(1_000_000_000).optional(),
  targetDate: z
    .string()
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid targetDate")
    .optional(),
  category: z.string().trim().min(1).max(60).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  status: z.enum(["active", "completed", "paused"]).optional(),
  description: z.string().trim().max(500).optional(),
});

export const addContributionSchema = z.object({
  amount: z.number().finite().positive().max(1_000_000_000),
  contributedAt: z
    .string()
    .refine(
      (v) => !Number.isNaN(new Date(v).getTime()),
      "Invalid contributedAt",
    )
    .optional(),
  notes: z.string().trim().max(500).optional().default(""),
});

export const listGoalsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(100).optional(),
  status: z.enum(["active", "completed", "paused"]).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  sortBy: z
    .enum([
      "targetDate",
      "targetAmountMinor",
      "currentAmountMinor",
      "createdAt",
    ])
    .optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});
