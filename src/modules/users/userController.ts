import { NextFunction, Request, Response } from "express";
import { requireValidObjectId } from "../../middlewares/validateMiddleware.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import { userService } from "./userService.js";

export const userController = {
  async getProfile(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const user = await userService.getProfile(req.user!.id);
      sendSuccess(res, user);
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const user = await userService.updateProfile(req.user!.id, req.body);
      sendSuccess(res, user);
    } catch (err) {
      next(err);
    }
  },

  async updateAvatar(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const user = await userService.updateAvatar(
        req.user!.id,
        req.body.avatarId,
      );
      sendSuccess(res, user);
    } catch (err) {
      next(err);
    }
  },

  async updateSettings(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const user = await userService.updateSettings(req.user!.id, req.body);
      sendSuccess(res, user);
    } catch (err) {
      next(err);
    }
  },

  async changePassword(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await userService.changePassword(
        req.user!.id,
        req.body.currentPassword,
        req.body.newPassword,
      );
      sendSuccess(res, { updated: true });
    } catch (err) {
      next(err);
    }
  },

  async listSessions(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const sessions = await userService.listSessions(req.user!.id);
      sendSuccess(res, sessions);
    } catch (err) {
      next(err);
    }
  },

  async revokeSession(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "session ID");
      await userService.revokeSession(req.user!.id, id);
      sendSuccess(res, { revoked: true });
    } catch (err) {
      next(err);
    }
  },

  async revokeAllSessions(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await userService.revokeAllSessions(req.user!.id);
      sendSuccess(res, { revokedAll: true });
    } catch (err) {
      next(err);
    }
  },

  async exportPersonalData(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const payload = await userService.exportPersonalData(req.user!.id);
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="finora-personal-data.json"',
      );
      res.setHeader("Content-Type", "application/json");
      res.status(200).send(JSON.stringify(payload, null, 2));
    } catch (err) {
      next(err);
    }
  },

  async deleteAccount(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await userService.deleteAccount(req.user!.id, req.body.password);
      res.clearCookie("finora_refresh_token", { path: "/api/v1/auth" });
      sendSuccess(res, { deleted: true });
    } catch (err) {
      next(err);
    }
  },
};
