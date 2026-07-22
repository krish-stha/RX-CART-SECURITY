import { Router } from "express";
import { MfaController } from "../controllers/mfa.controller";
import { protect } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { totpCodeSchema, mfaDisableSchema } from "../dtos/mfa.dto";
import { authLimiter } from "../middlewares/rateLimiters";

const router = Router();
const ctrl = new MfaController();

// All MFA management requires a logged-in user + strict rate limits
router.use(authLimiter, protect);

router.post("/setup", ctrl.setup);
router.post("/verify-setup", validate(totpCodeSchema), ctrl.verifySetup);
router.post("/disable", validate(mfaDisableSchema), ctrl.disable);

export default router;