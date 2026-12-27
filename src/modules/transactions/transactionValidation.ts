import { z } from "zod";

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const createTransactionSchema = z.object({
  title: z.string().trim().min(1).max(120),
  amount: z.number().finite().positive().max(1_000_000_000),
  type: z.enum(["income", "expense"]),
  categoryId: z.string().regex(objectIdRegex, "Invalid categoryId"),
  date: z
    .string()
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid date"),
  description: z.string().trim().max(300).optional().default(""),
  paymentMethod: z
    .enum([
      "cash",
      "debit_card",
      "credit_card",
      "bank_transfer",
      "mobile_wallet",
      "other",
    ])
    .optional()
    .default("debit_card"),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const updateTransactionSchema = createTransactionSchema.partial();

export const listTransactionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(100).optional(),
  type: z.enum(["income", "expense"]).optional(),
  categoryId: z.string().regex(objectIdRegex).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  sortBy: z.enum(["date", "amountMinor", "createdAt", "title"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});
