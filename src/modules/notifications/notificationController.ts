import { NextFunction, Request, Response } from "express";
import { requireValidObjectId } from "../../middlewares/validateMiddleware";
import { sendSuccess } from "../../utils/apiResponse";
import { notificationService } from "./notificationService.js";

export const notificationController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await notificationService.list(
        req.user!.id,
        req.query as Record<string, unknown>,
      );
      res.status(200).json({
        success: true,
        data: result.items,
        pagination: result.pagination,
        unreadCount: result.unreadCount,
      });
    } catch (err) {
      next(err);
    }
  },

  async markAsRead(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "notification ID");
      const notification = await notificationService.markAsRead(
        req.user!.id,
        id,
      );
      sendSuccess(res, notification);
    } catch (err) {
      next(err);
    }
  },

  async markAllAsRead(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await notificationService.markAllAsRead(req.user!.id);
      sendSuccess(res, { readAll: true });
    } catch (err) {
      next(err);
    }
  },
};
