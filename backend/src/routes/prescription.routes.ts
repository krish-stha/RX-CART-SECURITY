import { Router } from "express";
import { PrescriptionController } from "../controllers/prescription.controller";
import { protect, requireRole } from "../middlewares/auth.middleware";
import { validate, validateQuery } from "../middlewares/validate.middleware";
import { reviewSchema, queueQuery } from "../dtos/prescription.dto";
import { prescriptionUpload } from "../middlewares/upload.middleware";

const router = Router();
const ctrl = new PrescriptionController();

// The signed URL IS the authorization , token carries doc + viewer + expiry
router.get("/view", ctrl.view);

// Customer endpoints
router.post(
  "/",
  protect,
  requireRole("customer"),
  prescriptionUpload.single("file"),
  ctrl.upload
);
router.get("/mine", protect, requireRole("customer"), ctrl.listMine);

// Pharmacist endpoints
router.get(
  "/queue",
  protect,
  requireRole("pharmacist"),
  validateQuery(queueQuery),
  ctrl.queue
);
router.post(
  "/:id/review",
  protect,
  requireRole("pharmacist"),
  validate(reviewSchema),
  ctrl.review
);

// Customer (own) or pharmacist , service enforces the details
router.get("/:id/link", protect, ctrl.getViewLink);

export default router;