import { Router } from "express";
import { MfaController } from "../controllers/mfa.controller";
import { protect } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { totpCodeSchema, mfaDisableSchema, mfaLoginSchema } from "../dtos/mfa.dto";
import { authLimiter } from "../middlewares/rateLimiters";

const router = Router();
const ctrl = new MfaController();

// ── PUBLIC: Login phase 2 — user has mfaToken from password step ─────────────
// No protect middleware here — the user is not logged in yet.
// mfaToken proves they passed the password step.
router.post("/verify", authLimiter, validate(mfaLoginSchema), ctrl.verify);

// ── PROTECTED: MFA management — requires an active session ───────────────────
router.use(authLimiter, protect);
router.post("/setup", ctrl.setup);
router.post("/verify-setup", validate(totpCodeSchema), ctrl.verifySetup);
router.post("/disable", validate(mfaDisableSchema), ctrl.disable);

export default router;