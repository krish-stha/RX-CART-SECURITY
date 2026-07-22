import { Router } from "express";
import { PaymentController } from "../controllers/payment.controller";
import { protect, requireRole } from "../middlewares/auth.middleware";

const router = Router();
const ctrl = new PaymentController();

router.use(protect, requireRole("customer"));

router.post("/esewa/:orderId/init", ctrl.esewaInit);
router.post("/esewa/verify", ctrl.esewaVerify);
router.post("/khalti/:orderId/init", ctrl.khaltiInit);
router.post("/khalti/verify", ctrl.khaltiVerify);

export default router;