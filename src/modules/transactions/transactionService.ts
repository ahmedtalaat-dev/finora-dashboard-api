import { badRequest, notFound } from "../../utils/apiError";
import { toMinorUnits } from "../../utils/money";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { escapeRegex } from "../../utils/sanitize";
import { Category } from "../categories/categoryModel.js";
import {
  ITransaction,
  PaymentMethod,
  Transaction,
} from "./transactionModel.js";

export const transactionService = {
  async list(userId: string, query: Record<string, unknown>) {
    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      query,
      ["date", "amountMinor", "createdAt", "title"],
      "date",
    );

    const filter: Record<string, unknown> = { userId };

    if (query.type === "income" || query.type === "expense") {
      filter.type = query.type;
    }

    if (typeof query.categoryId === "string" && query.categoryId) {
      filter.categoryId = query.categoryId;
    }

    if (
      typeof query.startDate === "string" ||
      typeof query.endDate === "string"
    ) {
      const dateFilter: Record<string, Date> = {};
      if (typeof query.startDate === "string" && query.startDate) {
        const s = new Date(query.startDate);
        if (!Number.isNaN(s.getTime())) dateFilter.$gte = s;
      }
      if (typeof query.endDate === "string" && query.endDate) {
        const e = new Date(query.endDate);
        if (!Number.isNaN(e.getTime())) {
          e.setUTCHours(23, 59, 59, 999);
          dateFilter.$lte = e;
        }
      }
      if (Object.keys(dateFilter).length > 0) {
        filter.date = dateFilter;
      }
    }

    if (typeof query.search === "string" && query.search.trim().length > 0) {
      const regex = new RegExp(escapeRegex(query.search.trim()), "i");
      filter.$or = [{ title: regex }, { description: regex }, { notes: regex }];
    }

    const [items, total] = await Promise.all([
      Transaction.find(filter)
        .populate("categoryId", "name color icon type")
        .sort({ [sortBy]: sortOrder, _id: sortOrder })
        .skip(skip)
        .limit(limit),
      Transaction.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(page, limit, total),
    };
  },

  async getById(userId: string, transactionId: string): Promise<ITransaction> {
    const tx = await Transaction.findOne({
      _id: transactionId,
      userId,
    }).populate("categoryId", "name color icon type");
    if (!tx) throw notFound("Transaction not found");
    return tx;
  },

  async create(
    userId: string,
    input: {
      title: string;
      amount: number;
      type: "income" | "expense";
      categoryId: string;
      date: string;
      description?: string;
      paymentMethod?: PaymentMethod;
      notes?: string;
    },
  ): Promise<ITransaction> {
    const category = await Category.findOne({ _id: input.categoryId, userId });
    if (!category) {
      throw badRequest("Category not found or does not belong to your account");
    }

    const amountMinor = toMinorUnits(input.amount);
    if (amountMinor <= 0) {
      throw badRequest("Amount must be greater than zero");
    }

    const created = await Transaction.create({
      userId,
      title: input.title.trim(),
      amountMinor,
      type: input.type,
      categoryId: category._id,
      date: new Date(input.date),
      description: input.description?.trim() ?? "",
      paymentMethod: input.paymentMethod ?? "debit_card",
      notes: input.notes?.trim() ?? "",
    });

    return created.populate("categoryId", "name color icon type");
  },

  async update(
    userId: string,
    transactionId: string,
    input: Partial<{
      title: string;
      amount: number;
      type: "income" | "expense";
      categoryId: string;
      date: string;
      description: string;
      paymentMethod: PaymentMethod;
      notes: string;
    }>,
  ): Promise<ITransaction> {
    const tx = await Transaction.findOne({ _id: transactionId, userId });
    if (!tx) throw notFound("Transaction not found");

    if (input.categoryId !== undefined) {
      const category = await Category.findOne({
        _id: input.categoryId,
        userId,
      });
      if (!category) {
        throw badRequest(
          "Category not found or does not belong to your account",
        );
      }
      tx.categoryId = category._id;
    }

    if (input.title !== undefined) tx.title = input.title.trim();
    if (input.amount !== undefined) {
      const amountMinor = toMinorUnits(input.amount);
      if (amountMinor <= 0)
        throw badRequest("Amount must be greater than zero");
      tx.amountMinor = amountMinor;
    }
    if (input.type !== undefined) tx.type = input.type;
    if (input.date !== undefined) tx.date = new Date(input.date);
    if (input.description !== undefined)
      tx.description = input.description.trim();
    if (input.paymentMethod !== undefined)
      tx.paymentMethod = input.paymentMethod;
    if (input.notes !== undefined) tx.notes = input.notes.trim();

    await tx.save();
    return tx.populate("categoryId", "name color icon type");
  },

  async remove(userId: string, transactionId: string): Promise<void> {
    const deleted = await Transaction.findOneAndDelete({
      _id: transactionId,
      userId,
    });
    if (!deleted) throw notFound("Transaction not found");
  },
};
