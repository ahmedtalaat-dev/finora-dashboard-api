import mongoose from "mongoose";
import { conflict, notFound } from "../../utils/apiError";
import { Category, ICategory } from "./categoryModel.js";

const DEFAULT_CATEGORIES: Array<{
  name: string;
  type: "income" | "expense" | "both";
  color: string;
  icon: string;
}> = [
  { name: "Salary", type: "income", color: "#7C3AED", icon: "briefcase" },
  { name: "Freelance", type: "income", color: "#8B5CF6", icon: "laptop" },
  {
    name: "Investments",
    type: "income",
    color: "#16A34A",
    icon: "trending-up",
  },
  { name: "Housing & Rent", type: "expense", color: "#1E293B", icon: "home" },
  {
    name: "Food & Groceries",
    type: "expense",
    color: "#D97706",
    icon: "utensils",
  },
  { name: "Transportation", type: "expense", color: "#0284C7", icon: "car" },
  { name: "Utilities", type: "expense", color: "#6366F1", icon: "zap" },
  {
    name: "Healthcare",
    type: "expense",
    color: "#DC2626",
    icon: "heart-pulse",
  },
  { name: "Entertainment", type: "expense", color: "#9333EA", icon: "film" },
  { name: "Subscriptions", type: "expense", color: "#6D28D9", icon: "repeat" },
  { name: "Education", type: "expense", color: "#2563EB", icon: "book-open" },
  { name: "Other", type: "both", color: "#64748B", icon: "tag" },
];

export const categoryService = {
  async seedDefaultCategories(userId: string): Promise<void> {
    const docs = DEFAULT_CATEGORIES.map((cat) => ({
      ...cat,
      userId: new mongoose.Types.ObjectId(userId),
      isDefault: true,
    }));
    await Category.insertMany(docs, { ordered: false }).catch(() => undefined);
  },

  async list(
    userId: string,
    type?: "income" | "expense" | "both",
  ): Promise<ICategory[]> {
    const filter: Record<string, unknown> = { userId };
    if (type) {
      filter.$or = [{ type }, { type: "both" }];
    }
    return Category.find(filter).sort({ isDefault: -1, name: 1 });
  },

  async create(
    userId: string,
    input: {
      name: string;
      type: "income" | "expense" | "both";
      color?: string;
      icon?: string;
    },
  ): Promise<ICategory> {
    const existing = await Category.findOne({
      userId,
      name: input.name.trim(),
      type: input.type,
    });
    if (existing) {
      throw conflict("A category with this name and type already exists");
    }

    return Category.create({
      userId,
      name: input.name.trim(),
      type: input.type,
      color: input.color || "#7C3AED",
      icon: input.icon || "tag",
      isDefault: false,
    });
  },

  async update(
    userId: string,
    categoryId: string,
    input: Partial<{
      name: string;
      type: "income" | "expense" | "both";
      color: string;
      icon: string;
    }>,
  ): Promise<ICategory> {
    const category = await Category.findOne({ _id: categoryId, userId });
    if (!category) {
      throw notFound("Category not found");
    }

    if (input.name !== undefined) category.name = input.name.trim();
    if (input.type !== undefined) category.type = input.type;
    if (input.color !== undefined) category.color = input.color;
    if (input.icon !== undefined) category.icon = input.icon;

    await category.save();
    return category;
  },

  async remove(userId: string, categoryId: string): Promise<void> {
    const deleted = await Category.findOneAndDelete({
      _id: categoryId,
      userId,
    });
    if (!deleted) {
      throw notFound("Category not found");
    }
  },
};
