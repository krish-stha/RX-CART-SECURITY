import { Router } from "express";
import { PageController } from "../controllers/page.controller";
import { protect, requireRole } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { updatePageSchema } from "../dtos/page.dto";

const router = Router();
const ctrl = new PageController();

// Public — no auth needed to read about/privacy/terms
router.get("/public/:slug", ctrl.getPublic);

// Admin — manage content
router.use(protect, requireRole("admin"));
router.get("/", ctrl.listAll);
router.patch("/:slug", validate(updatePageSchema), ctrl.update);

export default router;