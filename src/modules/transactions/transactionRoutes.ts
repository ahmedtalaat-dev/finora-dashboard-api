import { Router } from "express";
import { authenticate } from "../../middlewares/authMiddleware";
import { validate } from "../../middlewares/validateMiddleware.js";
import { transactionController } from "./transactionController.js";
import {
  createTransactionSchema,
  listTransactionsQuerySchema,
  updateTransactionSchema,
} from "./transactionValidation.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  validate({ query: listTransactionsQuerySchema }),
  transactionController.list,
);
router.post(
  "/",
  validate({ body: createTransactionSchema }),
  transactionController.create,
);
router.get("/:id", transactionController.getById);
router.patch(
  "/:id",
  validate({ body: updateTransactionSchema }),
  transactionController.update,
);
router.delete("/:id", transactionController.remove);

export const transactionRoutes = router;
