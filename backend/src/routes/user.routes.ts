import {
  Router,
} from "express";

import {
  UserController,
} from "../controllers/user.controller";

import {
  PasswordController,
} from "../controllers/password.controller";

import {
  protect,
} from "../middlewares/auth.middleware";

import {
  avatarUpload,
} from "../middlewares/upload.middleware";

import {
  validate,
} from "../middlewares/validate.middleware";

import {
  changePasswordSchema,
} from "../dtos/password.dto";

import {
  authLimiter,
} from "../middlewares/rateLimiters";

const router = Router();

const userController =
  new UserController();

const passwordController =
  new PasswordController();

router.use(
  authLimiter,
  protect
);

router.patch(
  "/me/password",
  validate(
    changePasswordSchema
  ),
  passwordController.changePassword
);

router.post(
  "/me/avatar",
  avatarUpload.single("file"),
  userController.uploadAvatar
);

router.delete(
  "/me/avatar",
  userController.removeAvatar
);

export default router;