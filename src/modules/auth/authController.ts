import { NextFunction, Request, Response } from "express";
import { env } from "../../config/env.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import { authService } from "./authService.js";

const REFRESH_COOKIE_NAME = "finora_refresh_token";

function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.NODE_ENV === "production" ? "strict" : "lax",
    path: "/api/v1/auth",
    maxAge: authService.getRefreshCookieMaxAgeMs(),
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.NODE_ENV === "production" ? "strict" : "lax",
    path: "/api/v1/auth",
  });
}

function getClientMeta(req: Request): { userAgent: string; ipAddress: string } {
  return {
    userAgent: req.get("user-agent") || "Unknown device",
    ipAddress: req.ip || req.socket.remoteAddress || "0.0.0.0",
  };
}

export const authController = {
  async register(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { user, accessToken, refreshToken } = await authService.register(
        req.body,
        getClientMeta(req),
      );
      setRefreshCookie(res, refreshToken);
      sendSuccess(res, { user, accessToken }, 201);
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { user, accessToken, refreshToken } = await authService.login(
        req.body,
        getClientMeta(req),
      );
      setRefreshCookie(res, refreshToken);
      sendSuccess(res, { user, accessToken });
    } catch (err) {
      next(err);
    }
  },

  async refresh(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const rawToken =
        (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) || "";
      const { user, accessToken, refreshToken } = await authService.refresh(
        rawToken,
        getClientMeta(req),
      );
      setRefreshCookie(res, refreshToken);
      sendSuccess(res, { user, accessToken });
    } catch (err) {
      clearRefreshCookie(res);
      next(err);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
      await authService.logout(rawToken);
      clearRefreshCookie(res);
      sendSuccess(res, { loggedOut: true });
    } catch (err) {
      next(err);
    }
  },

  async forgotPassword(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await authService.forgotPassword(req.body.email);
      sendSuccess(res, {
        sent: true,
        message:
          "If an account matches that email, password reset instructions have been sent.",
      });
    } catch (err) {
      next(err);
    }
  },

  async resetPassword(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await authService.resetPassword(req.body.token, req.body.password);
      clearRefreshCookie(res);
      sendSuccess(res, { reset: true });
    } catch (err) {
      next(err);
    }
  },

  async verifyEmail(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await authService.verifyEmail(req.body.token);
      sendSuccess(res, { verified: true });
    } catch (err) {
      next(err);
    }
  },

  async resendVerification(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await authService.resendVerification(req.user!.id);
      sendSuccess(res, { sent: true });
    } catch (err) {
      next(err);
    }
  },
};
