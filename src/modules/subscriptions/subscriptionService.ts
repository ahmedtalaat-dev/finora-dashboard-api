import { runInTransaction } from "../../config/database.js";
import { badRequest, notFound } from "../../utils/apiError.js";
import { calculateNextPaymentDate } from "../../utils/dateHelpers.js";
import { fromMinorUnits, toMinorUnits } from "../../utils/money.js";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../utils/pagination.js";
import { escapeRegex } from "../../utils/sanitize.js";
import { Category } from "../categories/categoryModel.js";
import { SubscriptionPayment } from "../subscriptions/subscriptionPaymentModel.js";
import {
  BillingCycle,
  ISubscription,
  Subscription,
} from "./subscriptionModel.js";

function monthlyNormalizedMinor(
  amountMinor: number,
  billingCycle: BillingCycle,
): number {
  switch (billingCycle) {
    case "weekly":
      return Math.round((amountMinor * 52) / 12);
    case "monthly":
      return amountMinor;
    case "yearly":
      return Math.round(amountMinor / 12);
  }
}

export const subscriptionService = {
  async list(userId: string, query: Record<string, unknown>) {
    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      query,
      ["nextPaymentDate", "amountMinor", "name", "createdAt"],
      "nextPaymentDate",
    );

    const filter: Record<string, unknown> = { userId };
    if (
      query.status === "active" ||
      query.status === "paused" ||
      query.status === "cancelled"
    ) {
      filter.status = query.status;
    }
    if (
      query.billingCycle === "weekly" ||
      query.billingCycle === "monthly" ||
      query.billingCycle === "yearly"
    ) {
      filter.billingCycle = query.billingCycle;
    }
    if (typeof query.search === "string" && query.search.trim()) {
      const regex = new RegExp(escapeRegex(query.search.trim()), "i");
      filter.$or = [{ name: regex }, { description: regex }];
    }

    const [items, total, activeSubscriptions] = await Promise.all([
      Subscription.find(filter)
        .populate("categoryId", "name color icon")
        .sort({ [sortBy]: sortOrder, _id: sortOrder })
        .skip(skip)
        .limit(limit),
      Subscription.countDocuments(filter),
      Subscription.find({ userId, status: "active" }).select(
        "amountMinor billingCycle",
      ),
    ]);

    const monthlySpendingMinor = activeSubscriptions.reduce(
      (sum, sub) =>
        sum + monthlyNormalizedMinor(sub.amountMinor, sub.billingCycle),
      0,
    );

    return {
      items,
      pagination: buildPaginationMeta(page, limit, total),
      summary: {
        activeCount: activeSubscriptions.length,
        monthlySpending: fromMinorUnits(monthlySpendingMinor),
      },
    };
  },

  async getById(
    userId: string,
    subscriptionId: string,
  ): Promise<ISubscription> {
    const sub = await Subscription.findOne({
      _id: subscriptionId,
      userId,
    }).populate("categoryId", "name color icon");
    if (!sub) throw notFound("Subscription not found");
    return sub;
  },

  async create(
    userId: string,
    input: {
      name: string;
      amount: number;
      currency: "USD";
      billingCycle: BillingCycle;
      startDate: string;
      nextPaymentDate?: string;
      categoryId?: string | null;
      description?: string;
    },
  ): Promise<ISubscription> {
    if (input.categoryId) {
      const category = await Category.findOne({
        _id: input.categoryId,
        userId,
      });
      if (!category) throw badRequest("Category not found");
    }

    const amountMinor = toMinorUnits(input.amount);
    if (amountMinor <= 0) throw badRequest("Amount must be greater than zero");

    const startDate = new Date(input.startDate);
    const nextPaymentDate = input.nextPaymentDate
      ? new Date(input.nextPaymentDate)
      : calculateNextPaymentDate(startDate, input.billingCycle);

    const created = await Subscription.create({
      userId,
      name: input.name.trim(),
      amountMinor,
      currency: input.currency,
      billingCycle: input.billingCycle,
      startDate,
      nextPaymentDate,
      categoryId: input.categoryId ?? null,
      status: "active",
      description: input.description?.trim() ?? "",
    });

    return created.populate("categoryId", "name color icon");
  },

  async update(
    userId: string,
    subscriptionId: string,
    input: Partial<{
      name: string;
      amount: number;
      currency: "USD";
      billingCycle: BillingCycle;
      startDate: string;
      nextPaymentDate: string;
      categoryId: string | null;
      description: string;
    }>,
  ): Promise<ISubscription> {
    const sub = await Subscription.findOne({ _id: subscriptionId, userId });
    if (!sub) throw notFound("Subscription not found");

    if (input.categoryId) {
      const category = await Category.findOne({
        _id: input.categoryId,
        userId,
      });
      if (!category) throw badRequest("Category not found");
      sub.categoryId = category._id;
    } else if (input.categoryId === null) {
      sub.categoryId = null;
    }

    if (input.name !== undefined) sub.name = input.name.trim();
    if (input.amount !== undefined) {
      const amountMinor = toMinorUnits(input.amount);
      if (amountMinor <= 0)
        throw badRequest("Amount must be greater than zero");
      sub.amountMinor = amountMinor;
    }
    if (input.currency !== undefined) sub.currency = input.currency;
    if (input.billingCycle !== undefined) sub.billingCycle = input.billingCycle;
    if (input.startDate !== undefined)
      sub.startDate = new Date(input.startDate);
    if (input.nextPaymentDate !== undefined)
      sub.nextPaymentDate = new Date(input.nextPaymentDate);
    if (input.description !== undefined)
      sub.description = input.description.trim();

    await sub.save();
    return sub.populate("categoryId", "name color icon");
  },

  async changeStatus(
    userId: string,
    subscriptionId: string,
    status: "active" | "paused" | "cancelled",
  ): Promise<ISubscription> {
    const sub = await Subscription.findOne({ _id: subscriptionId, userId });
    if (!sub) throw notFound("Subscription not found");

    if (sub.status === "cancelled" && status === "active") {
      throw badRequest("Cancelled subscriptions cannot be resumed directly");
    }

    sub.status = status;
    if (status === "active" && sub.nextPaymentDate.getTime() < Date.now()) {
      sub.nextPaymentDate = calculateNextPaymentDate(
        new Date(),
        sub.billingCycle,
      );
    }
    await sub.save();
    return sub.populate("categoryId", "name color icon");
  },

  async remove(userId: string, subscriptionId: string): Promise<void> {
    await runInTransaction(async (session) => {
      const deleted = await Subscription.findOneAndDelete(
        { _id: subscriptionId, userId },
        { session: session ?? undefined },
      );
      if (!deleted) throw notFound("Subscription not found");
      await SubscriptionPayment.deleteMany(
        { subscriptionId, userId },
        { session: session ?? undefined },
      );
    });
  },

  async recordPayment(
    userId: string,
    subscriptionId: string,
    input: { amount?: number; paidAt?: string; notes?: string },
  ) {
    return runInTransaction(async (session) => {
      const sub = await Subscription.findOne({
        _id: subscriptionId,
        userId,
      }).session(session ?? null);
      if (!sub) throw notFound("Subscription not found");
      if (sub.status === "cancelled") {
        throw badRequest("Cannot record payment on a cancelled subscription");
      }

      const amountMinor =
        input.amount !== undefined
          ? toMinorUnits(input.amount)
          : sub.amountMinor;
      if (amountMinor <= 0)
        throw badRequest("Payment amount must be greater than zero");

      const paidAt = input.paidAt ? new Date(input.paidAt) : new Date();

      const [payment] = await SubscriptionPayment.create(
        [
          {
            userId,
            subscriptionId: sub._id,
            amountMinor,
            currency: sub.currency,
            paidAt,
            billingCycleSnapshot: sub.billingCycle,
            notes: input.notes?.trim() ?? "",
          },
        ],
        { session: session ?? undefined },
      );

      // Advance nextPaymentDate reliably without overwriting startDate or original amount
      const anchor =
        sub.nextPaymentDate.getTime() > paidAt.getTime()
          ? sub.nextPaymentDate
          : paidAt;
      sub.nextPaymentDate = calculateNextPaymentDate(anchor, sub.billingCycle);
      await sub.save({ session: session ?? undefined });

      return { subscription: sub, payment };
    });
  },

  async listPayments(
    userId: string,
    subscriptionId: string,
    query: Record<string, unknown>,
  ) {
    const sub = await Subscription.findOne({ _id: subscriptionId, userId });
    if (!sub) throw notFound("Subscription not found");

    const { page, limit, skip } = parsePagination(
      query,
      ["paidAt", "createdAt"],
      "paidAt",
    );

    const filter = { userId, subscriptionId };
    const [items, total] = await Promise.all([
      SubscriptionPayment.find(filter)
        .sort({ paidAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit),
      SubscriptionPayment.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(page, limit, total),
    };
  },
};
