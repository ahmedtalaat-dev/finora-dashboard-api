import { Router } from "express";
import { authenticate } from "../../middlewares/authMiddleware.js";
import { validate } from "../../middlewares/validateMiddleware.js";
import { userController } from "./userController.js";
import {
  changePasswordSchema,
  deleteAccountSchema,
  updateAvatarSchema,
  updateProfileSchema,
  updateSettingsSchema,
} from "./userValidation.js";

const router = Router();

router.use(authenticate);

router.get("/profile", userController.getProfile);
router.patch(
  "/profile",
  validate({ body: updateProfileSchema }),
  userController.updateProfile,
);
router.patch(
  "/profile/avatar",
  validate({ body: updateAvatarSchema }),
  userController.updateAvatar,
);
router.patch(
  "/settings",
  validate({ body: updateSettingsSchema }),
  userController.updateSettings,
);
router.patch(
  "/password",
  validate({ body: changePasswordSchema }),
  userController.changePassword,
);
router.get("/sessions", userController.listSessions);
router.delete("/sessions/:id", userController.revokeSession);
router.delete("/sessions", userController.revokeAllSessions);
router.get("/export-data", userController.exportPersonalData);
router.delete(
  "/account",
  validate({ body: deleteAccountSchema }),
  userController.deleteAccount,
);

export const userRoutes = router;
