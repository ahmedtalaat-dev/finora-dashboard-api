import { Router } from "express";
import { authenticate } from "../../middlewares/authMiddleware";
import { validate } from "../../middlewares/validateMiddleware";
import { subscriptionController } from "./subscriptionController.js";
import {
  createSubscriptionSchema,
  listSubscriptionsQuerySchema,
  recordSubscriptionPaymentSchema,
  updateSubscriptionSchema,
} from "./subscriptionValidation.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  validate({ query: listSubscriptionsQuerySchema }),
  subscriptionController.list,
);
router.post(
  "/",
  validate({ body: createSubscriptionSchema }),
  subscriptionController.create,
);
router.get("/:id", subscriptionController.getById);
router.patch(
  "/:id",
  validate({ body: updateSubscriptionSchema }),
  subscriptionController.update,
);
router.delete("/:id", subscriptionController.remove);
router.post("/:id/pause", subscriptionController.pause);
router.post("/:id/resume", subscriptionController.resume);
router.post("/:id/cancel", subscriptionController.cancel);
router.get("/:id/payments", subscriptionController.listPayments);
router.post(
  "/:id/payments",
  validate({ body: recordSubscriptionPaymentSchema }),
  subscriptionController.recordPayment,
);

export const subscriptionRoutes = router;
