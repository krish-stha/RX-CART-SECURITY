import { Router } from "express";
import { SettingsController } from "../controllers/settings.controller";
import { protect, requireRole } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { updateSettingsSchema, updatePageSchema } from "../dtos/settings.dto";
import { avatarUpload } from "../middlewares/upload.middleware";

const router = Router();
const ctrl = new SettingsController();

// Public
router.get("/", ctrl.getPublic);
router.get("/pages/:slug", ctrl.getPageContent);

// Admin
router.patch("/", protect, requireRole("admin"), validate(updateSettingsSchema), ctrl.update);
router.post("/logo", protect, requireRole("admin"), avatarUpload.single("file"), ctrl.uploadLogo);
router.put(
  "/pages/:slug",
  protect,
  requireRole("admin"),
  validate(updatePageSchema),
  ctrl.updatePage
);

export default router;