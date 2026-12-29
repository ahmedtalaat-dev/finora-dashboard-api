import { Router } from "express";
import { authenticate } from "../../middlewares/authMiddleware";
import { notificationController } from "./notificationController.js";

const router = Router();

router.use(authenticate);

router.get("/", notificationController.list);
router.patch("/read-all", notificationController.markAllAsRead);
router.patch("/:id/read", notificationController.markAsRead);

export const notificationRoutes = router;
