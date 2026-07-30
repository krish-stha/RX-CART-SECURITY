import { Router } from "express";

import { AuthController } from "../controllers/auth.controller";

import { validate } from "../middlewares/validate.middleware";

import {
  loginSchema,
  registerSchema,
} from "../dtos/auth.dto";

import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../dtos/passwordReset.dto";

import { mfaLoginSchema } from "../dtos/mfa.dto";

import { protect } from "../middlewares/auth.middleware";

import {
  authLimiter,
  captchaLimiter,
  loginLimiter,
  passwordResetLimiter,
} from "../middlewares/rateLimiters";

const router = Router();

const controller =
  new AuthController();

router.get(
  "/captcha",
  captchaLimiter,
  controller.captcha
);

router.use(authLimiter);

router.post(
  "/register",
  validate(registerSchema),
  controller.register
);

router.post(
  "/forgot-password",
  passwordResetLimiter,
  validate(forgotPasswordSchema),
  controller.forgotPassword
);

router.post(
  "/reset-password",
  passwordResetLimiter,
  validate(resetPasswordSchema),
  controller.resetPassword
);

router.post(
  "/login",
  loginLimiter,
  validate(loginSchema),
  controller.login
);

router.post(
  "/login/mfa",
  loginLimiter,
  validate(mfaLoginSchema),
  controller.loginMfa
);

router.post(
  "/refresh",
  controller.refresh
);

router.post(
  "/logout",
  controller.logout
);

router.get(
  "/me",
  protect,
  controller.me
);

export default router;
