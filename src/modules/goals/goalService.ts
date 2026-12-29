import mongoose from "mongoose";
import { runInTransaction } from "../../config/database.js";
import { badRequest, notFound } from "../../utils/apiError.js";
import { calculatePercentage, toMinorUnits } from "../../utils/money.js";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../utils/pagination.js";
import { escapeRegex } from "../../utils/sanitize.js";
import { GoalContribution } from "./goalContributionModel.js";
import { Notification } from "../notifications/notificationModel.js";
import { Goal, GoalPriority, GoalStatus, IGoal } from "./goalModel.js";

async function emitGoalNotifications(
  userId: string,
  goal: IGoal,
): Promise<void> {
  const pct = calculatePercentage(
    goal.currentAmountMinor,
    goal.targetAmountMinor,
  );
  const notificationsToCreate: Array<{
    type: "goal_milestone" | "goal_completed";
    title: string;
    message: string;
    dedupKey: string;
  }> = [];

  if (pct >= 100) {
    notificationsToCreate.push({
      type: "goal_completed",
      title: `Goal completed: ${goal.title}`,
      message: `You reached 100% of your "${goal.title}" savings goal.`,
      dedupKey: `goal:${goal._id.toString()}:completed`,
    });
  } else if (pct >= 75) {
    notificationsToCreate.push({
      type: "goal_milestone",
      title: `75% milestone reached: ${goal.title}`,
      message: `You have saved ${pct}% toward "${goal.title}".`,
      dedupKey: `goal:${goal._id.toString()}:milestone_75`,
    });
  } else if (pct >= 50) {
    notificationsToCreate.push({
      type: "goal_milestone",
      title: `Halfway there: ${goal.title}`,
      message: `You reached ${pct}% of your "${goal.title}" goal.`,
      dedupKey: `goal:${goal._id.toString()}:milestone_50`,
    });
  }

  for (const item of notificationsToCreate) {
    await Notification.updateOne(
      { userId: new mongoose.Types.ObjectId(userId), dedupKey: item.dedupKey },
      {
        $setOnInsert: {
          userId: new mongoose.Types.ObjectId(userId),
          type: item.type,
          title: item.title,
          message: item.message,
          entityType: "goal",
          entityId: goal._id,
          dedupKey: item.dedupKey,
          isRead: false,
        },
      },
      { upsert: true },
    );
  }
}

export const goalService = {
  async list(userId: string, query: Record<string, unknown>) {
    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      query,
      ["targetDate", "targetAmountMinor", "currentAmountMinor", "createdAt"],
      "targetDate",
    );

    const filter: Record<string, unknown> = { userId };
    if (
      query.status === "active" ||
      query.status === "completed" ||
      query.status === "paused"
    ) {
      filter.status = query.status;
    }
    if (
      query.priority === "low" ||
      query.priority === "medium" ||
      query.priority === "high"
    ) {
      filter.priority = query.priority;
    }
    if (typeof query.search === "string" && query.search.trim()) {
      const regex = new RegExp(escapeRegex(query.search.trim()), "i");
      filter.$or = [
        { title: regex },
        { category: regex },
        { description: regex },
      ];
    }

    const [items, total] = await Promise.all([
      Goal.find(filter)
        .sort({ [sortBy]: sortOrder, _id: sortOrder })
        .skip(skip)
        .limit(limit),
      Goal.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(page, limit, total),
    };
  },

  async getById(userId: string, goalId: string): Promise<IGoal> {
    const goal = await Goal.findOne({ _id: goalId, userId });
    if (!goal) throw notFound("Goal not found");
    return goal;
  },

  async create(
    userId: string,
    input: {
      title: string;
      targetAmount: number;
      initialAmount?: number;
      targetDate: string;
      category?: string;
      priority?: GoalPriority;
      description?: string;
    },
  ): Promise<IGoal> {
    const targetAmountMinor = toMinorUnits(input.targetAmount);
    if (targetAmountMinor <= 0)
      throw badRequest("Target amount must be positive");

    const initialAmountMinor = toMinorUnits(input.initialAmount ?? 0);

    const goal = await runInTransaction(async (session) => {
      const status: GoalStatus =
        initialAmountMinor >= targetAmountMinor ? "completed" : "active";
      const [created] = await Goal.create(
        [
          {
            userId,
            title: input.title.trim(),
            targetAmountMinor,
            currentAmountMinor: initialAmountMinor,
            targetDate: new Date(input.targetDate),
            category: input.category?.trim() || "Savings",
            priority: input.priority ?? "medium",
            status,
            description: input.description?.trim() ?? "",
          },
        ],
        { session: session ?? undefined },
      );

      if (initialAmountMinor > 0) {
        await GoalContribution.create(
          [
            {
              userId,
              goalId: created._id,
              amountMinor: initialAmountMinor,
              contributedAt: new Date(),
              notes: "Initial contribution",
            },
          ],
          { session: session ?? undefined },
        );
      }

      return created;
    });

    await emitGoalNotifications(userId, goal);
    return goal;
  },

  async update(
    userId: string,
    goalId: string,
    input: Partial<{
      title: string;
      targetAmount: number;
      targetDate: string;
      category: string;
      priority: GoalPriority;
      status: GoalStatus;
      description: string;
    }>,
  ): Promise<IGoal> {
    const goal = await Goal.findOne({ _id: goalId, userId });
    if (!goal) throw notFound("Goal not found");

    if (input.title !== undefined) goal.title = input.title.trim();
    if (input.targetAmount !== undefined) {
      const targetAmountMinor = toMinorUnits(input.targetAmount);
      if (targetAmountMinor <= 0)
        throw badRequest("Target amount must be positive");
      goal.targetAmountMinor = targetAmountMinor;
    }
    if (input.targetDate !== undefined)
      goal.targetDate = new Date(input.targetDate);
    if (input.category !== undefined) goal.category = input.category.trim();
    if (input.priority !== undefined) goal.priority = input.priority;
    if (input.description !== undefined)
      goal.description = input.description.trim();

    if (input.status !== undefined) {
      goal.status = input.status;
    } else if (goal.currentAmountMinor >= goal.targetAmountMinor) {
      goal.status = "completed";
    } else if (goal.status === "completed") {
      goal.status = "active";
    }

    await goal.save();
    return goal;
  },

  async remove(userId: string, goalId: string): Promise<void> {
    await runInTransaction(async (session) => {
      const deleted = await Goal.findOneAndDelete(
        { _id: goalId, userId },
        { session: session ?? undefined },
      );
      if (!deleted) throw notFound("Goal not found");
      await GoalContribution.deleteMany(
        { goalId, userId },
        { session: session ?? undefined },
      );
    });
  },

  async addContribution(
    userId: string,
    goalId: string,
    input: { amount: number; contributedAt?: string; notes?: string },
  ) {
    const amountMinor = toMinorUnits(input.amount);
    if (amountMinor <= 0)
      throw badRequest("Contribution amount must be positive");

    const result = await runInTransaction(async (session) => {
      const goal = await Goal.findOne({ _id: goalId, userId }).session(
        session ?? null,
      );
      if (!goal) throw notFound("Goal not found");

      const [contribution] = await GoalContribution.create(
        [
          {
            userId,
            goalId: goal._id,
            amountMinor,
            contributedAt: input.contributedAt
              ? new Date(input.contributedAt)
              : new Date(),
            notes: input.notes?.trim() ?? "",
          },
        ],
        { session: session ?? undefined },
      );

      // Recalculate strictly from actual GoalContribution records
      const agg = await GoalContribution.aggregate<{ totalMinor: number }>([
        {
          $match: {
            userId: new mongoose.Types.ObjectId(userId),
            goalId: goal._id,
          },
        },
        {
          $group: {
            _id: null,
            totalMinor: { $sum: "$amountMinor" },
          },
        },
      ]).session(session ?? null);

      const totalMinor = agg[0]?.totalMinor ?? 0;
      goal.currentAmountMinor = totalMinor;
      if (totalMinor >= goal.targetAmountMinor) {
        goal.status = "completed";
      } else if (goal.status === "paused") {
        goal.status = "active";
      }

      await goal.save({ session: session ?? undefined });
      return { goal, contribution };
    });

    await emitGoalNotifications(userId, result.goal);
    return result;
  },

  async listContributions(
    userId: string,
    goalId: string,
    query: Record<string, unknown>,
  ) {
    const goal = await Goal.findOne({ _id: goalId, userId });
    if (!goal) throw notFound("Goal not found");

    const { page, limit, skip } = parsePagination(
      query,
      ["contributedAt", "amountMinor", "createdAt"],
      "contributedAt",
    );

    const filter = { userId, goalId };
    const [items, total] = await Promise.all([
      GoalContribution.find(filter)
        .sort({ contributedAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit),
      GoalContribution.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(page, limit, total),
    };
  },
};
