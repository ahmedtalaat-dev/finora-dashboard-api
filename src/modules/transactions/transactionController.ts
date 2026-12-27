import { NextFunction, Request, Response } from "express";
import { requireValidObjectId } from "../../middlewares/validateMiddleware";
import { sendPaginated, sendSuccess } from "../../utils/apiResponse";
import { transactionService } from "./transactionService.js";

export const transactionController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await transactionService.list(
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
      const id = requireValidObjectId(req.params.id, "transaction ID");
      const tx = await transactionService.getById(req.user!.id, id);
      sendSuccess(res, tx);
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const tx = await transactionService.create(req.user!.id, req.body);
      sendSuccess(res, tx, 201);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "transaction ID");
      const tx = await transactionService.update(req.user!.id, id, req.body);
      sendSuccess(res, tx);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "transaction ID");
      await transactionService.remove(req.user!.id, id);
      sendSuccess(res, { deleted: true });
    } catch (err) {
      next(err);
    }
  },
};
