import { NextFunction, Request, Response } from "express";
import { requireValidObjectId } from "../../middlewares/validateMiddleware";
import { sendSuccess } from "../../utils/apiResponse";
import { categoryService } from "./categoryService.js";

export const categoryController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const type = req.query.type as "income" | "expense" | "both" | undefined;
      const categories = await categoryService.list(req.user!.id, type);
      sendSuccess(res, categories);
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = await categoryService.create(req.user!.id, req.body);
      sendSuccess(res, category, 201);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "category ID");
      const category = await categoryService.update(req.user!.id, id, req.body);
      sendSuccess(res, category);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = requireValidObjectId(req.params.id, "category ID");
      await categoryService.remove(req.user!.id, id);
      sendSuccess(res, { deleted: true });
    } catch (err) {
      next(err);
    }
  },
};
