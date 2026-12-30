import { NextFunction, Request, Response } from "express";
import { requireValidObjectId } from "../../middlewares/validateMiddleware";
import { sendPaginated, sendSuccess } from "../../utils/apiResponse";
import { debtService } from "./debtService.js";

export const debtController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await debtService.list(
        req.user!.id,
        req.query as Record<string, unknown>,
      );
      sendPaginated(res, result.items, result.pagination);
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
      const id = requireValidObjectId(req.params.id, "debt ID");
      const debt = await debtService.getById(req.user!.id, id);
      sendSuccess(res, debt);
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const debt = await debtService.create(req.user!.id, req.body);
      sendSuccess(res, debt, 201);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "debt ID");
      const debt = await debtService.update(req.user!.id, id, req.body);
      sendSuccess(res, debt);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "debt ID");
      await debtService.remove(req.user!.id, id);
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
      const id = requireValidObjectId(req.params.id, "debt ID");
      const result = await debtService.recordPayment(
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
      const id = requireValidObjectId(req.params.id, "debt ID");
      const result = await debtService.listPayments(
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
