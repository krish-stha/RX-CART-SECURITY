import { Router } from "express";
import { OrderController } from "../controllers/order.controller";
import { RefundController } from "../controllers/refund.controller";
import { protect, requireRole } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  checkoutSchema,
  advanceOrderSchema,
  cancelOrderSchema,
  updatePhoneSchema,
} from "../dtos/order.dto";
import { requestRefundSchema, processRefundSchema } from "../dtos/refund.dto";

const router = Router();
const ctrl = new OrderController();
const refund = new RefundController();

// ─────────────────────────────────────────────────────────────
// STATIC routes FIRST — Express matches routes top-to-bottom, so
// any literal path must be declared before the "/:id" catch-all.
// ─────────────────────────────────────────────────────────────
router.get("/track/:trackingNumber", ctrl.trackPublic);
router.get("/refunds", protect, requireRole("admin"), refund.list);
router.get("/mine", protect, requireRole("customer"), ctrl.listMine);
router.get("/", protect, requireRole("admin"), ctrl.adminList);
router.post(
  "/checkout",
  protect,
  requireRole("customer"),
  validate(checkoutSchema),
  ctrl.checkout
);

// ─────────────────────────────────────────────────────────────
// REFUND routes — declared BEFORE the generic "/:id" GET so they
// are never shadowed. Param is named ":orderId" to match the
// RefundController which reads req.params.orderId.
// ─────────────────────────────────────────────────────────────
router.post(
  "/:orderId/refund",
  protect,
  requireRole("customer"),
  validate(requestRefundSchema),
  refund.request
);
router.patch(
  "/:orderId/refund",
  protect,
  requireRole("admin"),
  validate(processRefundSchema),
  refund.process
);

// ─────────────────────────────────────────────────────────────
// Other param routes
// ─────────────────────────────────────────────────────────────
router.get("/:id", protect, ctrl.getOne);

router.patch(
  "/:id/phone",
  protect,
  requireRole("customer"),
  validate(updatePhoneSchema),
  ctrl.updateContactPhone
);

router.post(
  "/:id/cancel",
  protect,
  requireRole("customer"),
  validate(cancelOrderSchema),
  ctrl.cancelByCustomer
);
router.post(
  "/:id/cancel-admin",
  protect,
  requireRole("admin"),
  validate(cancelOrderSchema),
  ctrl.cancelByAdmin
);
router.patch(
  "/:id/status",
  protect,
  requireRole("admin"),
  validate(advanceOrderSchema),
  ctrl.advance
);

export default router;