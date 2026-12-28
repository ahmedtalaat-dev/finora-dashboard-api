import { z } from "zod";

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const createSubscriptionSchema = z.object({
  name: z.string().trim().min(1).max(120),
  amount: z.number().finite().positive().max(100_000_000),
  currency: z.enum(["USD"]).optional().default("USD"),
  billingCycle: z.enum(["weekly", "monthly", "yearly"]),
  startDate: z
    .string()
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid startDate"),
  nextPaymentDate: z
    .string()
    .refine(
      (v) => !Number.isNaN(new Date(v).getTime()),
      "Invalid nextPaymentDate",
    )
    .optional(),
  categoryId: z.string().regex(objectIdRegex).nullable().optional(),
  description: z.string().trim().max(500).optional().default(""),
});

export const updateSubscriptionSchema = createSubscriptionSchema.partial();

export const recordSubscriptionPaymentSchema = z.object({
  amount: z.number().finite().positive().max(100_000_000).optional(),
  paidAt: z
    .string()
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid paidAt")
    .optional(),
  notes: z.string().trim().max(500).optional().default(""),
});

export const listSubscriptionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(100).optional(),
  status: z.enum(["active", "paused", "cancelled"]).optional(),
  billingCycle: z.enum(["weekly", "monthly", "yearly"]).optional(),
  sortBy: z
    .enum(["nextPaymentDate", "amountMinor", "name", "createdAt"])
    .optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});
