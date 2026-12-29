import mongoose, { Document, Schema } from "mongoose";
import { fromMinorUnits } from "../../utils/money.js";

export interface IGoalContribution extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  goalId: mongoose.Types.ObjectId;
  amountMinor: number;
  contributedAt: Date;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const goalContributionSchema = new Schema<IGoalContribution>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    goalId: {
      type: Schema.Types.ObjectId,
      ref: "Goal",
      required: true,
      index: true,
    },
    amountMinor: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "amountMinor must be an integer",
      },
    },
    contributedAt: {
      type: Date,
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        const obj = ret as Record<string, unknown>;
        obj.id = String(obj._id);
        obj.amount = fromMinorUnits(Number(obj.amountMinor ?? 0));
        delete obj._id;
        delete obj.__v;
        return obj;
      },
    },
  },
);

goalContributionSchema.index({ userId: 1, goalId: 1, contributedAt: -1 });

export const GoalContribution = mongoose.model<IGoalContribution>(
  "GoalContribution",
  goalContributionSchema,
);
