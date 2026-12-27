import { z } from "zod";

export const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(60),
  type: z.enum(["income", "expense", "both"]),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a valid hex color")
    .optional()
    .default("#7C3AED"),
  icon: z.string().trim().min(1).max(40).optional().default("tag"),
});

export const updateCategorySchema = createCategorySchema.partial();

export const listCategoriesQuerySchema = z.object({
  type: z.enum(["income", "expense", "both"]).optional(),
});
