import mongoose from "mongoose";
import { calculatePercentage, fromMinorUnits } from "../../utils/money.js";
import { Debt } from "../debts/debtModel.js";
import { Goal } from "../goals/goalModel.js";
import { Subscription } from "../subscriptions/subscriptionModel.js";
import { Transaction } from "../transactions/transactionModel.js";

export interface UnusualSpendingAlert {
  categoryId: string;
  categoryName: string;
  currentMonthAmount: number;
  historicalAverageAmount: number;
  increasePercentage: number;
}

export interface InsightEngineOutput {
  engine: "deterministic_rules_v1";
  generatedAt: string;
  savingsRate: number;
  monthlyComparison: {
    currentMonthIncome: number;
    previousMonthIncome: number;
    incomeChangePercent: number;
    currentMonthExpenses: number;
    previousMonthExpenses: number;
    expenseChangePercent: number;
  };
  trends: Array<{
    month: string;
    income: number;
    expenses: number;
    savings: number;
  }>;
  topSpendingCategories: Array<{
    categoryId: string;
    name: string;
    color: string;
    amount: number;
    percentage: number;
  }>;
  subscriptionAnalysis: {
    activeCount: number;
    monthlyTotal: number;
    yearlyProjected: number;
  };
  debtSummary: {
    owedByMeTotal: number;
    owedByMeRemaining: number;
    owedToMeTotal: number;
    owedToMeRemaining: number;
    overdueCount: number;
  };
  goalSummary: {
    totalGoals: number;
    completedGoals: number;
    activeGoals: number;
    overallProgressPercentage: number;
    totalTarget: number;
    totalSaved: number;
  };
  unusualSpendingAlerts: UnusualSpendingAlert[];
}

function pctDelta(current: number, previous: number): number {
  if (previous <= 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export const insightsService = {
  async generateInsights(userId: string): Promise<InsightEngineOutput> {
    const objectId = new mongoose.Types.ObjectId(userId);
    const now = new Date();
    const currentMonthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    );
    const prevMonthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1),
    );
    const prevMonthEnd = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59, 999),
    );
    const sixMonthsStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1),
    );
    const threeMonthsStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 3, 1),
    );

    const [
      monthlyAgg,
      currentCatAgg,
      baselineCatAgg,
      subscriptions,
      debts,
      goals,
    ] = await Promise.all([
      Transaction.aggregate<{
        _id: { year: number; month: number; type: "income" | "expense" };
        totalMinor: number;
      }>([
        {
          $match: {
            userId: objectId,
            date: { $gte: sixMonthsStart, $lte: now },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$date" },
              month: { $month: "$date" },
              type: "$type",
            },
            totalMinor: { $sum: "$amountMinor" },
          },
        },
      ]),
      Transaction.aggregate<{
        _id: mongoose.Types.ObjectId;
        totalMinor: number;
        name: string;
        color: string;
      }>([
        {
          $match: {
            userId: objectId,
            type: "expense",
            date: { $gte: currentMonthStart, $lte: now },
          },
        },
        {
          $group: { _id: "$categoryId", totalMinor: { $sum: "$amountMinor" } },
        },
        {
          $lookup: {
            from: "categories",
            localField: "_id",
            foreignField: "_id",
            as: "cat",
          },
        },
        { $unwind: { path: "$cat", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            totalMinor: 1,
            name: { $ifNull: ["$cat.name", "Uncategorized"] },
            color: { $ifNull: ["$cat.color", "#64748b"] },
          },
        },
        { $sort: { totalMinor: -1 } },
      ]),
      Transaction.aggregate<{
        _id: mongoose.Types.ObjectId;
        totalMinor: number;
      }>([
        {
          $match: {
            userId: objectId,
            type: "expense",
            date: { $gte: threeMonthsStart, $lt: currentMonthStart },
          },
        },
        {
          $group: { _id: "$categoryId", totalMinor: { $sum: "$amountMinor" } },
        },
      ]),
      Subscription.find({ userId, status: "active" }),
      Debt.find({ userId }),
      Goal.find({ userId }),
    ]);

    const monthMap = new Map<
      string,
      { incomeMinor: number; expenseMinor: number }
    >();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1),
      );
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      monthMap.set(key, { incomeMinor: 0, expenseMinor: 0 });
    }
    for (const row of monthlyAgg) {
      const key = `${row._id.year}-${String(row._id.month).padStart(2, "0")}`;
      const bucket = monthMap.get(key);
      if (bucket) {
        if (row._id.type === "income") bucket.incomeMinor = row.totalMinor;
        else bucket.expenseMinor = row.totalMinor;
      }
    }

    const trends = Array.from(monthMap.entries()).map(([month, v]) => ({
      month,
      income: fromMinorUnits(v.incomeMinor),
      expenses: fromMinorUnits(v.expenseMinor),
      savings: fromMinorUnits(v.incomeMinor - v.expenseMinor),
    }));

    const currKey = `${currentMonthStart.getUTCFullYear()}-${String(
      currentMonthStart.getUTCMonth() + 1,
    ).padStart(2, "0")}`;
    const prevKey = `${prevMonthStart.getUTCFullYear()}-${String(
      prevMonthStart.getUTCMonth() + 1,
    ).padStart(2, "0")}`;

    const currBucket = monthMap.get(currKey) ?? {
      incomeMinor: 0,
      expenseMinor: 0,
    };
    const prevBucket = monthMap.get(prevKey) ?? {
      incomeMinor: 0,
      expenseMinor: 0,
    };
    void prevMonthEnd;

    const savingsRate =
      currBucket.incomeMinor > 0
        ? Math.round(
            ((currBucket.incomeMinor - currBucket.expenseMinor) /
              currBucket.incomeMinor) *
              100 *
              10,
          ) / 10
        : 0;

    const totalCurrentExpensesMinor = currentCatAgg.reduce(
      (s, c) => s + c.totalMinor,
      0,
    );
    const topSpendingCategories = currentCatAgg.slice(0, 6).map((c) => ({
      categoryId: String(c._id),
      name: c.name,
      color: c.color,
      amount: fromMinorUnits(c.totalMinor),
      percentage: calculatePercentage(c.totalMinor, totalCurrentExpensesMinor),
    }));

    // Deterministic anomaly detection: compare current month category spending vs 3-month average
    const baselineMap = new Map<string, number>();
    for (const row of baselineCatAgg) {
      baselineMap.set(String(row._id), Math.round(row.totalMinor / 3));
    }

    const unusualSpendingAlerts: UnusualSpendingAlert[] = [];
    for (const cat of currentCatAgg) {
      const avgMinor = baselineMap.get(String(cat._id)) ?? 0;
      if (
        avgMinor > 0 &&
        cat.totalMinor > avgMinor * 1.35 &&
        cat.totalMinor - avgMinor >= 5000
      ) {
        unusualSpendingAlerts.push({
          categoryId: String(cat._id),
          categoryName: cat.name,
          currentMonthAmount: fromMinorUnits(cat.totalMinor),
          historicalAverageAmount: fromMinorUnits(avgMinor),
          increasePercentage: pctDelta(cat.totalMinor, avgMinor),
        });
      }
    }

    const monthlySubMinor = subscriptions.reduce((sum, s) => {
      if (s.billingCycle === "weekly")
        return sum + Math.round((s.amountMinor * 52) / 12);
      if (s.billingCycle === "yearly")
        return sum + Math.round(s.amountMinor / 12);
      return sum + s.amountMinor;
    }, 0);

    let owedByMeTotalMinor = 0;
    let owedByMeRemMinor = 0;
    let owedToMeTotalMinor = 0;
    let owedToMeRemMinor = 0;
    let overdueCount = 0;
    for (const d of debts) {
      if (d.type === "owed_by_me") {
        owedByMeTotalMinor += d.originalAmountMinor;
        owedByMeRemMinor += d.remainingAmountMinor;
      } else {
        owedToMeTotalMinor += d.originalAmountMinor;
        owedToMeRemMinor += d.remainingAmountMinor;
      }
      if (d.remainingAmountMinor > 0 && d.dueDate.getTime() < now.getTime()) {
        overdueCount += 1;
      }
    }

    const totalGoalTargetMinor = goals.reduce(
      (s, g) => s + g.targetAmountMinor,
      0,
    );
    const totalGoalSavedMinor = goals.reduce(
      (s, g) => s + g.currentAmountMinor,
      0,
    );
    const completedGoals = goals.filter((g) => g.status === "completed").length;

    return {
      engine: "deterministic_rules_v1",
      generatedAt: now.toISOString(),
      savingsRate,
      monthlyComparison: {
        currentMonthIncome: fromMinorUnits(currBucket.incomeMinor),
        previousMonthIncome: fromMinorUnits(prevBucket.incomeMinor),
        incomeChangePercent: pctDelta(
          currBucket.incomeMinor,
          prevBucket.incomeMinor,
        ),
        currentMonthExpenses: fromMinorUnits(currBucket.expenseMinor),
        previousMonthExpenses: fromMinorUnits(prevBucket.expenseMinor),
        expenseChangePercent: pctDelta(
          currBucket.expenseMinor,
          prevBucket.expenseMinor,
        ),
      },
      trends,
      topSpendingCategories,
      subscriptionAnalysis: {
        activeCount: subscriptions.length,
        monthlyTotal: fromMinorUnits(monthlySubMinor),
        yearlyProjected: fromMinorUnits(monthlySubMinor * 12),
      },
      debtSummary: {
        owedByMeTotal: fromMinorUnits(owedByMeTotalMinor),
        owedByMeRemaining: fromMinorUnits(owedByMeRemMinor),
        owedToMeTotal: fromMinorUnits(owedToMeTotalMinor),
        owedToMeRemaining: fromMinorUnits(owedToMeRemMinor),
        overdueCount,
      },
      goalSummary: {
        totalGoals: goals.length,
        completedGoals,
        activeGoals: goals.filter((g) => g.status === "active").length,
        overallProgressPercentage: calculatePercentage(
          totalGoalSavedMinor,
          totalGoalTargetMinor,
        ),
        totalTarget: fromMinorUnits(totalGoalTargetMinor),
        totalSaved: fromMinorUnits(totalGoalSavedMinor),
      },
      unusualSpendingAlerts,
    };
  },
};
