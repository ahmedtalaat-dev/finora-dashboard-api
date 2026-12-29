import mongoose, { Document, Schema } from "mongoose";
import { calculatePercentage, fromMinorUnits } from "../../utils/money.js";

export type GoalPriority = "low" | "medium" | "high";
export type GoalStatus = "active" | "completed" | "paused";

export interface IGoal extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  title: string;
  targetAmountMinor: number;
  currentAmountMinor: number;
  targetDate: Date;
  category: string;
  priority: GoalPriority;
  status: GoalStatus;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

const goalSchema = new Schema<IGoal>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    targetAmountMinor: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "targetAmountMinor must be an integer",
      },
    },
    currentAmountMinor: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "currentAmountMinor must be an integer",
      },
    },
    targetDate: {
      type: Date,
      required: true,
    },
    category: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "Savings",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["active", "completed", "paused"],
      default: "active",
    },
    description: {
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
        const targetMinor = Number(obj.targetAmountMinor ?? 0);
        const currentMinor = Number(obj.currentAmountMinor ?? 0);
        const remainingMinor = Math.max(0, targetMinor - currentMinor);

        obj.id = String(obj._id);
        obj.targetAmount = fromMinorUnits(targetMinor);
        obj.currentAmount = fromMinorUnits(currentMinor);
        obj.remainingAmount = fromMinorUnits(remainingMinor);
        obj.progressPercentage = calculatePercentage(currentMinor, targetMinor);
        delete obj._id;
        delete obj.__v;
        return obj;
      },
    },
  },
);

goalSchema.index({ userId: 1, status: 1 });
goalSchema.index({ userId: 1, targetDate: 1 });

export const Goal = mongoose.model<IGoal>("Goal", goalSchema);
