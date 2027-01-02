import { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { insightsService } from "./insightsService.js";

export const insightsController = {
  async getInsights(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const insights = await insightsService.generateInsights(req.user!.id);
      sendSuccess(res, insights);
    } catch (err) {
      next(err);
    }
  },
};
