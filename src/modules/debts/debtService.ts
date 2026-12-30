import mongoose from "mongoose";
import { runInTransaction } from "../../config/database.js";
import { badRequest, notFound } from "../../utils/apiError.js";
import { toMinorUnits } from "../../utils/money.js";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../utils/pagination.js";
import { escapeRegex } from "../../utils/sanitize.js";
import { DebtPayment } from "./debtPaymentModel.js";
import { Debt, DebtStatus, DebtType, IDebt } from "./debtModel.js";

function computeDebtStatus(
  paidAmountMinor: number,
  remainingAmountMinor: number,
  dueDate: Date,
): DebtStatus {
  if (remainingAmountMinor === 0) {
    return "paid";
  }
  if (dueDate.getTime() < Date.now()) {
    return "overdue";
  }
  if (paidAmountMinor > 0) {
    return "partially_paid";
  }
  return "active";
}

export const debtService = {
  async list(userId: string, query: Record<string, unknown>) {
    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      query,
      ["dueDate", "remainingAmountMinor", "originalAmountMinor", "createdAt"],
      "dueDate",
    );

    const filter: Record<string, unknown> = { userId };
    if (query.type === "owed_by_me" || query.type === "owed_to_me") {
      filter.type = query.type;
    }
    if (
      query.status === "active" ||
      query.status === "partially_paid" ||
      query.status === "paid" ||
      query.status === "overdue"
    ) {
      filter.status = query.status;
    }
    if (typeof query.search === "string" && query.search.trim()) {
      const regex = new RegExp(escapeRegex(query.search.trim()), "i");
      filter.$or = [
        { title: regex },
        { counterparty: regex },
        { description: regex },
      ];
    }

    const [items, total] = await Promise.all([
      Debt.find(filter)
        .sort({ [sortBy]: sortOrder, _id: sortOrder })
        .skip(skip)
        .limit(limit),
      Debt.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(page, limit, total),
    };
  },

  async getById(userId: string, debtId: string): Promise<IDebt> {
    const debt = await Debt.findOne({ _id: debtId, userId });
    if (!debt) throw notFound("Debt not found");
    return debt;
  },

  async create(
    userId: string,
    input: {
      type: DebtType;
      title: string;
      counterparty: string;
      originalAmount: number;
      dueDate: string;
      description?: string;
    },
  ): Promise<IDebt> {
    const originalAmountMinor = toMinorUnits(input.originalAmount);
    if (originalAmountMinor <= 0) {
      throw badRequest("Original amount must be greater than zero");
    }

    const dueDate = new Date(input.dueDate);
    const status = computeDebtStatus(0, originalAmountMinor, dueDate);

    return Debt.create({
      userId,
      type: input.type,
      title: input.title.trim(),
      counterparty: input.counterparty.trim(),
      originalAmountMinor,
      paidAmountMinor: 0,
      remainingAmountMinor: originalAmountMinor,
      dueDate,
      description: input.description?.trim() ?? "",
      status,
    });
  },

  async update(
    userId: string,
    debtId: string,
    input: Partial<{
      type: DebtType;
      title: string;
      counterparty: string;
      originalAmount: number;
      dueDate: string;
      description: string;
    }>,
  ): Promise<IDebt> {
    const debt = await Debt.findOne({ _id: debtId, userId });
    if (!debt) throw notFound("Debt not found");

    if (input.type !== undefined) debt.type = input.type;
    if (input.title !== undefined) debt.title = input.title.trim();
    if (input.counterparty !== undefined)
      debt.counterparty = input.counterparty.trim();
    if (input.dueDate !== undefined) debt.dueDate = new Date(input.dueDate);
    if (input.description !== undefined)
      debt.description = input.description.trim();

    if (input.originalAmount !== undefined) {
      const nextOriginalMinor = toMinorUnits(input.originalAmount);
      if (nextOriginalMinor < debt.paidAmountMinor) {
        throw badRequest(
          "Original amount cannot be less than already paid amount",
        );
      }
      debt.originalAmountMinor = nextOriginalMinor;
    }

    debt.remainingAmountMinor = Math.max(
      0,
      debt.originalAmountMinor - debt.paidAmountMinor,
    );
    debt.status = computeDebtStatus(
      debt.paidAmountMinor,
      debt.remainingAmountMinor,
      debt.dueDate,
    );

    await debt.save();
    return debt;
  },

  async remove(userId: string, debtId: string): Promise<void> {
    await runInTransaction(async (session) => {
      const deleted = await Debt.findOneAndDelete(
        { _id: debtId, userId },
        { session: session ?? undefined },
      );
      if (!deleted) throw notFound("Debt not found");
      await DebtPayment.deleteMany(
        { debtId, userId },
        { session: session ?? undefined },
      );
    });
  },

  async recordPayment(
    userId: string,
    debtId: string,
    input: { amount: number; paidAt?: string; notes?: string },
  ) {
    const amountMinor = toMinorUnits(input.amount);
    if (amountMinor <= 0) {
      throw badRequest("Payment amount must be greater than zero");
    }

    return runInTransaction(async (session) => {
      const debt = await Debt.findOne({ _id: debtId, userId }).session(
        session ?? null,
      );
      if (!debt) throw notFound("Debt not found");

      // Enforce financial rule: Remaining = Original - Total recorded payments, no overpayment
      if (amountMinor > debt.remainingAmountMinor) {
        throw badRequest(
          "Payment amount cannot exceed the remaining debt balance",
          undefined,
          "PAYMENT_EXCEEDS_REMAINING",
        );
      }

      const [payment] = await DebtPayment.create(
        [
          {
            userId,
            debtId: debt._id,
            amountMinor,
            paidAt: input.paidAt ? new Date(input.paidAt) : new Date(),
            notes: input.notes?.trim() ?? "",
          },
        ],
        { session: session ?? undefined },
      );

      // Recompute total recorded payments atomically from DebtPayment collection
      const agg = await DebtPayment.aggregate<{ totalPaidMinor: number }>([
        {
          $match: {
            userId: new mongoose.Types.ObjectId(userId),
            debtId: debt._id,
          },
        },
        {
          $group: {
            _id: null,
            totalPaidMinor: { $sum: "$amountMinor" },
          },
        },
      ]).session(session ?? null);

      const totalPaidMinor = agg[0]?.totalPaidMinor ?? 0;
      const remainingMinor = Math.max(
        0,
        debt.originalAmountMinor - totalPaidMinor,
      );

      debt.paidAmountMinor = totalPaidMinor;
      debt.remainingAmountMinor = remainingMinor;
      debt.status = computeDebtStatus(
        totalPaidMinor,
        remainingMinor,
        debt.dueDate,
      );

      await debt.save({ session: session ?? undefined });
      return { debt, payment };
    });
  },

  async listPayments(
    userId: string,
    debtId: string,
    query: Record<string, unknown>,
  ) {
    const debt = await Debt.findOne({ _id: debtId, userId });
    if (!debt) throw notFound("Debt not found");

    const { page, limit, skip } = parsePagination(
      query,
      ["paidAt", "amountMinor", "createdAt"],
      "paidAt",
    );

    const filter = { userId, debtId };
    const [items, total] = await Promise.all([
      DebtPayment.find(filter)
        .sort({ paidAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit),
      DebtPayment.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(page, limit, total),
    };
  },
};
