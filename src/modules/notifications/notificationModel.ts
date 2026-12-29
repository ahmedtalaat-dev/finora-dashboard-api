import mongoose, { Document, Schema } from "mongoose";

export type NotificationType =
  | "subscription_due"
  | "debt_due"
  | "debt_overdue"
  | "goal_milestone"
  | "goal_completed";

export interface INotification extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  entityType: "subscription" | "debt" | "goal";
  entityId: mongoose.Types.ObjectId;
  dedupKey: string;
  isRead: boolean;
  readAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "subscription_due",
        "debt_due",
        "debt_overdue",
        "goal_milestone",
        "goal_completed",
      ],
      required: true,
    },
    title: { type: String, required: true, maxlength: 140 },
    message: { type: String, required: true, maxlength: 500 },
    entityType: {
      type: String,
      enum: ["subscription", "debt", "goal"],
      required: true,
    },
    entityId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    dedupKey: {
      type: String,
      required: true,
      maxlength: 160,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        const obj = ret as Record<string, unknown>;
        obj.id = String(obj._id);
        delete obj._id;
        delete obj.__v;
        return obj;
      },
    },
  },
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, dedupKey: 1 }, { unique: true });

export const Notification = mongoose.model<INotification>(
  "Notification",
  notificationSchema,
);
