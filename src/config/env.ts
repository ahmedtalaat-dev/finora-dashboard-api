import crypto from "node:crypto";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const isProd = process.env.NODE_ENV === "production";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  PORT: z.coerce.number().int().positive().default(5000),

  MONGODB_URI: isProd
    ? z.string().min(1, "MONGODB_URI is required in production")
    : z.string().default("mongodb://127.0.0.1:27017/finora"),

  FRONTEND_URL: z.string().url().default("http://localhost:3000"),

  JWT_ACCESS_SECRET: isProd
    ? z
        .string()
        .min(
          32,
          "JWT_ACCESS_SECRET must be at least 32 characters in production",
        )
    : z.string().optional(),

  JWT_REFRESH_SECRET: isProd
    ? z
        .string()
        .min(
          32,
          "JWT_REFRESH_SECRET must be at least 32 characters in production",
        )
    : z.string().optional(),

  ACCESS_TOKEN_EXPIRES_IN: z.string().default("15m"),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default("7d"),
  SMTP_HOST: z.string().optional().default(""),
  SMTP_PORT: z.coerce.number().int().positive().default(587),

  SMTP_SECURE: z
    .string()
    .optional()
    .default("false")
    .transform((v) => v === "true"),

  SMTP_USER: z.string().optional().default(""),
  SMTP_PASS: z.string().optional().default(""),
  EMAIL_FROM: z.string().default("Finora <no-reply@finora.app>"),
  REDIS_URL: z.string().optional().default(""),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error(
    "Invalid environment configuration:",
    parsed.error.flatten().fieldErrors,
  );
  process.exit(1);
}

const ephemeralAccessSecret = crypto.randomBytes(32).toString("hex");
const ephemeralRefreshSecret = crypto.randomBytes(32).toString("hex");

export const env = {
  ...parsed.data,
  JWT_ACCESS_SECRET:
    parsed.data.JWT_ACCESS_SECRET && parsed.data.JWT_ACCESS_SECRET.length >= 16
      ? parsed.data.JWT_ACCESS_SECRET
      : ephemeralAccessSecret,
  JWT_REFRESH_SECRET:
    parsed.data.JWT_REFRESH_SECRET &&
    parsed.data.JWT_REFRESH_SECRET.length >= 16
      ? parsed.data.JWT_REFRESH_SECRET
      : ephemeralRefreshSecret,
};
