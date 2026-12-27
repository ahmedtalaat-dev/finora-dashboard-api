import { Router } from "express";
import { authenticate } from "../../middlewares/authMiddleware";
import { validate } from "../../middlewares/validateMiddleware.js";
import { categoryController } from "./categoryController.js";
import {
  createCategorySchema,
  listCategoriesQuerySchema,
  updateCategorySchema,
} from "./categoryValidation.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  validate({ query: listCategoriesQuerySchema }),
  categoryController.list,
);
router.post(
  "/",
  validate({ body: createCategorySchema }),
  categoryController.create,
);
router.patch(
  "/:id",
  validate({ body: updateCategorySchema }),
  categoryController.update,
);
router.delete("/:id", categoryController.remove);

export const categoryRoutes = router;
