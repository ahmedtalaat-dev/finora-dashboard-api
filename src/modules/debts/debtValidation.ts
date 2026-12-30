import { z } from "zod";

export const createDebtSchema = z.object({
  type: z.enum(["owed_by_me", "owed_to_me"]),
  title: z.string().trim().min(1).max(120),
  counterparty: z.string().trim().min(1).max(120),
  originalAmount: z.number().finite().positive().max(1_000_000_000),
  dueDate: z
    .string()
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid dueDate"),
  description: z.string().trim().max(500).optional().default(""),
});

export const updateDebtSchema = z.object({
  type: z.enum(["owed_by_me", "owed_to_me"]).optional(),
  title: z.string().trim().min(1).max(120).optional(),
  counterparty: z.string().trim().min(1).max(120).optional(),
  originalAmount: z.number().finite().positive().max(1_000_000_000).optional(),
  dueDate: z
    .string()
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid dueDate")
    .optional(),
  description: z.string().trim().max(500).optional(),
});

export const recordDebtPaymentSchema = z.object({
  amount: z.number().finite().positive().max(1_000_000_000),
  paidAt: z
    .string()
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid paidAt")
    .optional(),
  notes: z.string().trim().max(500).optional().default(""),
});

export const listDebtsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(100).optional(),
  type: z.enum(["owed_by_me", "owed_to_me"]).optional(),
  status: z.enum(["active", "partially_paid", "paid", "overdue"]).optional(),
  sortBy: z
    .enum([
      "dueDate",
      "remainingAmountMinor",
      "originalAmountMinor",
      "createdAt",
    ])
    .optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});
