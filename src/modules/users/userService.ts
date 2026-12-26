import argon2 from "argon2";
import mongoose from "mongoose";
import { badRequest, notFound, unauthorized } from "../../utils/apiError.js";
import { PasswordResetToken } from "../auth/passwordResetTokenModel.js";
import { RefreshSession } from "../auth/refreshSessionModel.js";
import { IUser, User } from "./userModel.js";

export const userService = {
  async getProfile(userId: string): Promise<IUser> {
    const user = await User.findById(userId);
    if (!user) throw notFound("User not found");
    return user;
  },

  async updateProfile(
    userId: string,
    input: Partial<{
      fullName: string;
    }>,
  ): Promise<IUser> {
    const user = await User.findById(userId);
    if (!user) throw notFound("User not found");

    if (input.fullName !== undefined) user.fullName = input.fullName.trim();

    await user.save();
    return user;
  },

  async updateAvatar(userId: string, avatarId: number): Promise<IUser> {
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { avatarId } },
      { new: true, runValidators: true },
    );
    if (!user) throw notFound("User not found");
    return user;
  },

  async updateSettings(
    userId: string,
    input: {
      notificationPreferences?: Partial<IUser["notificationPreferences"]>;
      privacySettings?: Partial<IUser["privacySettings"]>;
    },
  ): Promise<IUser> {
    const user = await User.findById(userId);
    if (!user) throw notFound("User not found");

    if (input.notificationPreferences) {
      user.notificationPreferences = {
        ...user.notificationPreferences,
        ...input.notificationPreferences,
      };
    }

    if (input.privacySettings) {
      user.privacySettings = {
        ...user.privacySettings,
        ...input.privacySettings,
      };
    }

    await user.save();
    return user;
  },

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await User.findById(userId).select("+passwordHash");
    if (!user) throw notFound("User not found");

    const valid = await argon2.verify(user.passwordHash, currentPassword);
    if (!valid) {
      throw badRequest(
        "Current password is incorrect",
        undefined,
        "INVALID_CURRENT_PASSWORD",
      );
    }

    user.passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });
    await user.save();

    await RefreshSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  },

  async listSessions(userId: string) {
    const sessions = await RefreshSession.find({
      userId,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    })
      .sort({ lastUsedAt: -1 })
      .select("userAgent ipAddress lastUsedAt createdAt expiresAt");

    return sessions.map((s) => ({
      id: s._id.toString(),
      userAgent: s.userAgent,
      ipAddress: s.ipAddress,
      lastUsedAt: s.lastUsedAt,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
    }));
  },

  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const updated = await RefreshSession.findOneAndUpdate(
      { _id: sessionId, userId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    if (!updated) throw notFound("Session not found");
  },

  async revokeAllSessions(userId: string): Promise<void> {
    await RefreshSession.updateMany(
      { userId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  },

  async exportPersonalData(userId: string) {
    const user = await User.findById(userId);
    if (!user) throw notFound("User not found");

    const db = mongoose.connection.db;
    const objectId = new mongoose.Types.ObjectId(userId);
  },

  async deleteAccount(userId: string, password: string): Promise<void> {
    const user = await User.findById(userId).select("+passwordHash");
    if (!user) throw notFound("User not found");

    const valid = await argon2.verify(user.passwordHash, password);
    if (!valid) {
      throw unauthorized("Password verification failed");
    }

    const objectId = new mongoose.Types.ObjectId(userId);
    const db = mongoose.connection.db;

    await Promise.all([
      RefreshSession.deleteMany({ userId }),
      PasswordResetToken.deleteMany({ userId }),
      db
        ? db.collection("transactions").deleteMany({ userId: objectId })
        : Promise.resolve(),
      db
        ? db.collection("subscriptions").deleteMany({ userId: objectId })
        : Promise.resolve(),
      db
        ? db.collection("subscriptionpayments").deleteMany({ userId: objectId })
        : Promise.resolve(),
      db
        ? db.collection("goals").deleteMany({ userId: objectId })
        : Promise.resolve(),
      db
        ? db.collection("goalcontributions").deleteMany({ userId: objectId })
        : Promise.resolve(),
      db
        ? db.collection("debts").deleteMany({ userId: objectId })
        : Promise.resolve(),
      db
        ? db.collection("debtpayments").deleteMany({ userId: objectId })
        : Promise.resolve(),
      db
        ? db.collection("notifications").deleteMany({ userId: objectId })
        : Promise.resolve(),
      User.deleteOne({ _id: objectId }),
    ]);
  },
};
