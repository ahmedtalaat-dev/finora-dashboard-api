import { Router } from "express";
import { authenticate } from "../../middlewares/authMiddleware.js";
import { authRateLimiter } from "../../middlewares/rateLimiterMiddleware.js";
import { validate } from "../../middlewares/validateMiddleware.js";
import { authController } from "./authController.js";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "./authValidation.js";

const router = Router();

router.post(
  "/register",
  authRateLimiter,
  validate({ body: registerSchema }),
  authController.register,
);
router.post(
  "/login",
  authRateLimiter,
  validate({ body: loginSchema }),
  authController.login,
);
router.post("/logout", authController.logout);
router.post("/refresh", authRateLimiter, authController.refresh);
router.post(
  "/forgot-password",
  authRateLimiter,
  validate({ body: forgotPasswordSchema }),
  authController.forgotPassword,
);
router.post(
  "/reset-password",
  authRateLimiter,
  validate({ body: resetPasswordSchema }),
  authController.resetPassword,
);
router.post(
  "/verify-email",
  validate({ body: verifyEmailSchema }),
  authController.verifyEmail,
);
router.post(
  "/resend-verification",
  authenticate,
  authController.resendVerification,
);

export const authRoutes = router;
