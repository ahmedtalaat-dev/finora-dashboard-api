import { NextFunction, Request, Response } from "express";
import { requireValidObjectId } from "../../middlewares/validateMiddleware";
import { sendPaginated, sendSuccess } from "../../utils/apiResponse";
import { goalService } from "./goalService.js";

export const goalController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await goalService.list(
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
      const id = requireValidObjectId(req.params.id, "goal ID");
      const goal = await goalService.getById(req.user!.id, id);
      sendSuccess(res, goal);
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const goal = await goalService.create(req.user!.id, req.body);
      sendSuccess(res, goal, 201);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "goal ID");
      const goal = await goalService.update(req.user!.id, id, req.body);
      sendSuccess(res, goal);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "goal ID");
      await goalService.remove(req.user!.id, id);
      sendSuccess(res, { deleted: true });
    } catch (err) {
      next(err);
    }
  },

  async addContribution(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "goal ID");
      const result = await goalService.addContribution(
        req.user!.id,
        id,
        req.body,
      );
      sendSuccess(res, result, 201);
    } catch (err) {
      next(err);
    }
  },

  async listContributions(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "goal ID");
      const result = await goalService.listContributions(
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
