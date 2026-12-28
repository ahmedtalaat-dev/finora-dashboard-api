import mongoose, { Document, Schema } from "mongoose";
import { fromMinorUnits } from "../../utils/money.js";

export interface ISubscriptionPayment extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  subscriptionId: mongoose.Types.ObjectId;
  amountMinor: number;
  currency: "USD";
  paidAt: Date;
  billingCycleSnapshot: "weekly" | "monthly" | "yearly";
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionPaymentSchema = new Schema<ISubscriptionPayment>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    subscriptionId: {
      type: Schema.Types.ObjectId,
      ref: "Subscription",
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
    currency: {
      type: String,
      enum: ["USD"],
      default: "USD",
      required: true,
    },
    paidAt: {
      type: Date,
      required: true,
    },
    billingCycleSnapshot: {
      type: String,
      enum: ["weekly", "monthly", "yearly"],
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

subscriptionPaymentSchema.index({ userId: 1, subscriptionId: 1, paidAt: -1 });

export const SubscriptionPayment = mongoose.model<ISubscriptionPayment>(
  "SubscriptionPayment",
  subscriptionPaymentSchema,
);
