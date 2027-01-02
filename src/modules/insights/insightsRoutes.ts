import { Router } from "express";
import { authenticate } from "../../middlewares/authMiddleware";
import { insightsController } from "./insightsController.js";

const router = Router();

router.use(authenticate);
router.get("/", insightsController.getInsights);

export const insightsRoutes = router;
