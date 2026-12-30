import mongoose, { Document, Schema } from "mongoose";
import { fromMinorUnits } from "../../utils/money.js";

export interface IDebtPayment extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  debtId: mongoose.Types.ObjectId;
  amountMinor: number;
  paidAt: Date;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const debtPaymentSchema = new Schema<IDebtPayment>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    debtId: {
      type: Schema.Types.ObjectId,
      ref: "Debt",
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
    paidAt: {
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

debtPaymentSchema.index({ userId: 1, debtId: 1, paidAt: -1 });

export const DebtPayment = mongoose.model<IDebtPayment>(
  "DebtPayment",
  debtPaymentSchema,
);
