import { Router } from "express";

import {
  SettingsController,
} from "../controllers/settings.controller";

import {
  protect,
  requireRole,
} from "../middlewares/auth.middleware";

import {
  validate,
} from "../middlewares/validate.middleware";

import {
  updateSettingsSchema,
} from "../dtos/settings.dto";

import {
  avatarUpload,
} from "../middlewares/upload.middleware";

const router = Router();

const controller =
  new SettingsController();

/*
 * Public company settings.
 */
router.get(
  "/",
  controller.getPublic
);

/*
 * Administrator settings update.
 */
router.patch(
  "/",
  protect,
  requireRole("admin"),
  validate(updateSettingsSchema),
  controller.update
);

/*
 * Administrator logo upload.
 */
router.post(
  "/logo",
  protect,
  requireRole("admin"),
  avatarUpload.single("file"),
  controller.uploadLogo
);

export default router;