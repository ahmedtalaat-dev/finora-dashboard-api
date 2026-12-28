import { NextFunction, Request, Response } from "express";
import { requireValidObjectId } from "../../middlewares/validateMiddleware";
import { sendPaginated, sendSuccess } from "../../utils/apiResponse";
import { subscriptionService } from "./subscriptionService.js";

export const subscriptionController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await subscriptionService.list(
        req.user!.id,
        req.query as Record<string, unknown>,
      );
      res.status(200).json({
        success: true,
        data: result.items,
        pagination: result.pagination,
        summary: result.summary,
      });
    } catch (err) {
      next(err);
    }
  },

  async getById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "subscription ID");
      const sub = await subscriptionService.getById(req.user!.id, id);
      sendSuccess(res, sub);
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const sub = await subscriptionService.create(req.user!.id, req.body);
      sendSuccess(res, sub, 201);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "subscription ID");
      const sub = await subscriptionService.update(req.user!.id, id, req.body);
      sendSuccess(res, sub);
    } catch (err) {
      next(err);
    }
  },

  async pause(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "subscription ID");
      const sub = await subscriptionService.changeStatus(
        req.user!.id,
        id,
        "paused",
      );
      sendSuccess(res, sub);
    } catch (err) {
      next(err);
    }
  },

  async resume(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "subscription ID");
      const sub = await subscriptionService.changeStatus(
        req.user!.id,
        id,
        "active",
      );
      sendSuccess(res, sub);
    } catch (err) {
      next(err);
    }
  },

  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "subscription ID");
      const sub = await subscriptionService.changeStatus(
        req.user!.id,
        id,
        "cancelled",
      );
      sendSuccess(res, sub);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "subscription ID");
      await subscriptionService.remove(req.user!.id, id);
      sendSuccess(res, { deleted: true });
    } catch (err) {
      next(err);
    }
  },

  async recordPayment(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "subscription ID");
      const result = await subscriptionService.recordPayment(
        req.user!.id,
        id,
        req.body,
      );
      sendSuccess(res, result, 201);
    } catch (err) {
      next(err);
    }
  },

  async listPayments(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "subscription ID");
      const result = await subscriptionService.listPayments(
        req.user!.id,
        id,
        req.query as Record<string, unknown>,
      );
      sendPaginated(res, result.items, result.pagination);
    } catch (err) {
      next(err);
    }
  },
};
