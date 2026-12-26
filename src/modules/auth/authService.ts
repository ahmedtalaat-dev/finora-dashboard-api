import crypto from "node:crypto";
import argon2 from "argon2";
import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../../config/env.js";
import { badRequest, conflict, unauthorized } from "../../utils/apiError.js";
import { IUser, User } from "../users/userModel.js";
import { PasswordResetToken } from "./passwordResetTokenModel.js";
import { RefreshSession } from "./refreshSessionModel.js";

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function parseDurationMs(duration: string, fallbackMs: number): number {
  const match = /^(\d+)([smhd])$/.exec(duration.trim());
  if (!match) return fallbackMs;
  const num = Number(match[1]);
  const unit = match[2];
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return num * multipliers[unit];
}

const REFRESH_TTL_MS = parseDurationMs(
  env.REFRESH_TOKEN_EXPIRES_IN,
  7 * 24 * 60 * 60 * 1000,
);

function signAccessToken(userId: string): string {
  const options: SignOptions = {
    expiresIn: env.ACCESS_TOKEN_EXPIRES_IN as SignOptions["expiresIn"],
  };
  return jwt.sign(
    { sub: userId, type: "access" },
    env.JWT_ACCESS_SECRET,
    options,
  );
}

async function createRefreshSession(
  userId: string,
  familyId: string,
  meta: { userAgent: string; ipAddress: string },
): Promise<string> {
  const rawToken = crypto.randomBytes(48).toString("hex");
  const tokenHash = sha256(rawToken);

  await RefreshSession.create({
    userId,
    tokenHash,
    familyId,
    userAgent: meta.userAgent.slice(0, 300),
    ipAddress: meta.ipAddress.slice(0, 64),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });

  return rawToken;
}

export const authService = {
  async register(
    input: {
      fullName: string;
      email: string;
      password: string;
    },
    meta: { userAgent: string; ipAddress: string },
  ): Promise<{ user: IUser; accessToken: string; refreshToken: string }> {
    const existing = await User.findOne({ email: input.email });
    if (existing) {
      throw conflict(
        "An account with this email already exists",
        "EMAIL_EXISTS",
      );
    }

    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
    });
    const rawVerifyToken = crypto.randomBytes(32).toString("hex");
    const avatarId = crypto.randomInt(1, 31);

    const user = await User.create({
      fullName: input.fullName,
      email: input.email,
      passwordHash,
      avatarId,
      emailVerified: false,
      emailVerificationTokenHash: sha256(rawVerifyToken),
      emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const familyId = crypto.randomUUID();
    const refreshToken = await createRefreshSession(
      user._id.toString(),
      familyId,
      meta,
    );
    const accessToken = signAccessToken(user._id.toString());

    return { user, accessToken, refreshToken };
  },

  async login(
    input: { email: string; password: string },
    meta: { userAgent: string; ipAddress: string },
  ): Promise<{ user: IUser; accessToken: string; refreshToken: string }> {
    const user = await User.findOne({ email: input.email }).select(
      "+passwordHash",
    );
    if (!user) {
      throw unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
    }

    const validPassword = await argon2.verify(
      user.passwordHash,
      input.password,
    );
    if (!validPassword) {
      throw unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
    }

    const familyId = crypto.randomUUID();
    const refreshToken = await createRefreshSession(
      user._id.toString(),
      familyId,
      meta,
    );
    const accessToken = signAccessToken(user._id.toString());

    return { user, accessToken, refreshToken };
  },

  async refresh(
    rawRefreshToken: string,
    meta: { userAgent: string; ipAddress: string },
  ): Promise<{ user: IUser; accessToken: string; refreshToken: string }> {
    if (!rawRefreshToken) {
      throw unauthorized("Refresh token missing", "REFRESH_MISSING");
    }

    const tokenHash = sha256(rawRefreshToken);
    const session = await RefreshSession.findOne({ tokenHash });

    if (!session) {
      throw unauthorized("Invalid refresh session", "REFRESH_INVALID");
    }

    if (session.revokedAt) {
      await RefreshSession.updateMany(
        { familyId: session.familyId, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
      throw unauthorized(
        "Refresh token reuse detected. Please sign in again.",
        "REFRESH_REUSED",
      );
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      session.revokedAt = new Date();
      await session.save();
      throw unauthorized("Refresh session expired", "REFRESH_EXPIRED");
    }

    const user = await User.findById(session.userId);
    if (!user) {
      throw unauthorized("Account no longer exists");
    }

    const nextRawToken = crypto.randomBytes(48).toString("hex");
    const nextTokenHash = sha256(nextRawToken);

    session.revokedAt = new Date();
    session.replacedByTokenHash = nextTokenHash;
    session.lastUsedAt = new Date();
    await session.save();

    await RefreshSession.create({
      userId: user._id,
      tokenHash: nextTokenHash,
      familyId: session.familyId,
      userAgent: meta.userAgent.slice(0, 300),
      ipAddress: meta.ipAddress.slice(0, 64),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    });

    const accessToken = signAccessToken(user._id.toString());
    return { user, accessToken, refreshToken: nextRawToken };
  },

  async logout(rawRefreshToken?: string): Promise<void> {
    if (!rawRefreshToken) return;
    const tokenHash = sha256(rawRefreshToken);
    await RefreshSession.updateOne(
      { tokenHash, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  },

  async forgotPassword(email: string): Promise<void> {
    const user = await User.findOne({ email });
    if (!user) {
      return;
    }

    await PasswordResetToken.updateMany(
      { userId: user._id, usedAt: null },
      { $set: { usedAt: new Date() } },
    );

    const rawToken = crypto.randomBytes(32).toString("hex");
    await PasswordResetToken.create({
      userId: user._id,
      tokenHash: sha256(rawToken),
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });
  },

  async resetPassword(rawToken: string, newPassword: string): Promise<void> {
    const tokenHash = sha256(rawToken);
    const record = await PasswordResetToken.findOne({ tokenHash });

    if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) {
      throw badRequest(
        "Invalid or expired password reset token",
        undefined,
        "INVALID_RESET_TOKEN",
      );
    }

    const user = await User.findById(record.userId);
    if (!user) {
      throw badRequest("Invalid or expired password reset token");
    }

    user.passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });
    await user.save();

    record.usedAt = new Date();
    await record.save();

    await RefreshSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  },

  async verifyEmail(rawToken: string): Promise<void> {
    const tokenHash = sha256(rawToken);
    const user = await User.findOne({
      emailVerificationTokenHash: tokenHash,
      emailVerificationExpiresAt: { $gt: new Date() },
    }).select("+emailVerificationTokenHash +emailVerificationExpiresAt");

    if (!user) {
      throw badRequest(
        "Invalid or expired verification token",
        undefined,
        "INVALID_VERIFY_TOKEN",
      );
    }

    user.emailVerified = true;
    user.emailVerificationTokenHash = null;
    user.emailVerificationExpiresAt = null;
    await user.save();
  },

  async resendVerification(userId: string): Promise<void> {
    const user = await User.findById(userId);
    if (!user) {
      throw unauthorized("User not found");
    }
    if (user.emailVerified) {
      throw badRequest("Email is already verified");
    }

    const rawVerifyToken = crypto.randomBytes(32).toString("hex");
    user.emailVerificationTokenHash = sha256(rawVerifyToken);
    user.emailVerificationExpiresAt = new Date(
      Date.now() + 24 * 60 * 60 * 1000,
    );
    await user.save();
  },

  getRefreshCookieMaxAgeMs(): number {
    return REFRESH_TTL_MS;
  },
};
