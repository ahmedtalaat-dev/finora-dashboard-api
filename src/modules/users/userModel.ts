import mongoose, { Document, Schema } from "mongoose";

export interface NotificationPreferences {
  subscriptionReminders: boolean;
  debtReminders: boolean;
  goalReminders: boolean;
  emailAlerts: boolean;
}

export interface PrivacySettings {
  hideBalancesByDefault: boolean;
  allowSessionTracking: boolean;
}

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  fullName: string;
  email: string;
  passwordHash: string;
  avatarId: number;
  emailVerified: boolean;
  emailVerificationTokenHash?: string | null;
  emailVerificationExpiresAt?: Date | null;
  notificationPreferences: NotificationPreferences;
  privacySettings: PrivacySettings;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    avatarId: {
      type: Number,
      default: 1,
      min: 1,
      max: 30,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    emailVerificationExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
    notificationPreferences: {
      subscriptionReminders: { type: Boolean, default: true },
      debtReminders: { type: Boolean, default: true },
      goalReminders: { type: Boolean, default: true },
      emailAlerts: { type: Boolean, default: true },
    },
    privacySettings: {
      hideBalancesByDefault: { type: Boolean, default: false },
      allowSessionTracking: { type: Boolean, default: true },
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
        delete obj.passwordHash;
        delete obj.emailVerificationTokenHash;
        delete obj.emailVerificationExpiresAt;
        return obj;
      },
    },
  },
);

export const User = mongoose.model<IUser>("User", userSchema);
