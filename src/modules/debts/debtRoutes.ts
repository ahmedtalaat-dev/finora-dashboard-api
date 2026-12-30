import { Router } from "express";
import { authenticate } from "../../middlewares/authMiddleware";
import { validate } from "../../middlewares/validateMiddleware";
import { debtController } from "./debtController.js";
import {
  createDebtSchema,
  listDebtsQuerySchema,
  recordDebtPaymentSchema,
  updateDebtSchema,
} from "./debtValidation.js";

const router = Router();

router.use(authenticate);

router.get("/", validate({ query: listDebtsQuerySchema }), debtController.list);
router.post("/", validate({ body: createDebtSchema }), debtController.create);
router.get("/:id", debtController.getById);
router.patch(
  "/:id",
  validate({ body: updateDebtSchema }),
  debtController.update,
);
router.delete("/:id", debtController.remove);
router.get("/:id/payments", debtController.listPayments);
router.post(
  "/:id/payments",
  validate({ body: recordDebtPaymentSchema }),
  debtController.recordPayment,
);

export const debtRoutes = router;
