import mongoose, { Document, Schema } from "mongoose";
import { fromMinorUnits } from "../../utils/money.js";

export type DebtType = "owed_by_me" | "owed_to_me";
export type DebtStatus = "active" | "partially_paid" | "paid" | "overdue";

export interface IDebt extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  type: DebtType;
  title: string;
  counterparty: string;
  originalAmountMinor: number;
  paidAmountMinor: number;
  remainingAmountMinor: number;
  dueDate: Date;
  description: string;
  status: DebtStatus;
  createdAt: Date;
  updatedAt: Date;
}

const debtSchema = new Schema<IDebt>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["owed_by_me", "owed_to_me"],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    counterparty: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    originalAmountMinor: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "originalAmountMinor must be an integer",
      },
    },
    paidAmountMinor: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "paidAmountMinor must be an integer",
      },
    },
    remainingAmountMinor: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "remainingAmountMinor must be an integer",
      },
    },
    dueDate: {
      type: Date,
      required: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    status: {
      type: String,
      enum: ["active", "partially_paid", "paid", "overdue"],
      default: "active",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        const obj = ret as Record<string, unknown>;
        obj.id = String(obj._id);
        obj.originalAmount = fromMinorUnits(
          Number(obj.originalAmountMinor ?? 0),
        );
        obj.paidAmount = fromMinorUnits(Number(obj.paidAmountMinor ?? 0));
        obj.remainingAmount = fromMinorUnits(
          Number(obj.remainingAmountMinor ?? 0),
        );
        delete obj._id;
        delete obj.__v;
        return obj;
      },
    },
  },
);

debtSchema.index({ userId: 1, status: 1 });
debtSchema.index({ userId: 1, dueDate: 1 });
debtSchema.index({ userId: 1, type: 1 });

export const Debt = mongoose.model<IDebt>("Debt", debtSchema);
