import { Router } from "express";
import { AuthController } from "../controllers/auth.controller";
import { validate } from "../middlewares/validate.middleware";
import { registerSchema, loginSchema } from "../dtos/auth.dto";
import { mfaLoginSchema } from "../dtos/mfa.dto";
import { protect } from "../middlewares/auth.middleware";
import { authLimiter, loginLimiter } from "../middlewares/rateLimiters";

const router = Router();
const ctrl = new AuthController();

router.use(authLimiter);

router.post("/register", validate(registerSchema), ctrl.register);
router.post("/login", loginLimiter, validate(loginSchema), ctrl.login);
router.post("/login/mfa", loginLimiter, validate(mfaLoginSchema), ctrl.loginMfa);
router.post("/refresh", ctrl.refresh);
router.post("/logout", ctrl.logout);
router.get("/me", protect, ctrl.me);

export default router;