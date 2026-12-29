import { Router } from "express";
import { authenticate } from "../../middlewares/authMiddleware";
import { validate } from "../../middlewares/validateMiddleware.js";
import { goalController } from "./goalController.js";
import {
  addContributionSchema,
  createGoalSchema,
  listGoalsQuerySchema,
  updateGoalSchema,
} from "./goalValidation.js";

const router = Router();

router.use(authenticate);

router.get("/", validate({ query: listGoalsQuerySchema }), goalController.list);
router.post("/", validate({ body: createGoalSchema }), goalController.create);
router.get("/:id", goalController.getById);
router.patch(
  "/:id",
  validate({ body: updateGoalSchema }),
  goalController.update,
);
router.delete("/:id", goalController.remove);
router.get("/:id/contributions", goalController.listContributions);
router.post(
  "/:id/contributions",
  validate({ body: addContributionSchema }),
  goalController.addContribution,
);

export const goalRoutes = router;
