import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";

// Import routes
import { authRoutes } from "./modules/auth/authRoutes.js";
import { userRoutes } from "./modules/users/userRoutes.js";
import { categoryRoutes } from "./modules/categories/categoryRoutes.js";
import { transactionRoutes } from "./modules/transactions/transactionRoutes.js";
import { subscriptionRoutes } from "./modules/subscriptions/subscriptionRoutes.js";
import { goalRoutes } from "./modules/goals/goalRoutes.js";
import { notificationRoutes } from "./modules/notifications/notificationRoutes.js";
import { debtRoutes } from "./modules/debts/debtRoutes.js";
import { insightsRoutes } from "./modules/insights/insightsRoutes.js";

import { apiRateLimiter } from "./middlewares/rateLimiterMiddleware.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);

  app.use(helmet());

  const allowedOrigins = new Set(
    env.FRONTEND_URL.split(",")
      .map((o) => o.trim())
      .filter(Boolean),
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
        } else {
          callback(new Error("Origin not allowed by CORS"));
        }
      },
      credentials: true,
      methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    }),
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false, limit: "1mb" }));
  app.use(cookieParser());

  app.get("/api/v1/health", (_req, res) => {
    res.status(200).json({
      success: true,
      data: { status: "ok", service: "finora-backend" },
    });
  });

  app.use("/api/v1", apiRateLimiter);

  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/users", userRoutes);
  app.use("/api/v1/categories", categoryRoutes);
  app.use("/api/v1/transactions", transactionRoutes);
  app.use("/api/v1/subscriptions", subscriptionRoutes);
  app.use("/api/v1/goals", goalRoutes);
  app.use("/api/v1/notifications", notificationRoutes);
  app.use("/api/v1/debts", debtRoutes);
  app.use("/api/v1/insights", insightsRoutes);

  return app;
}
