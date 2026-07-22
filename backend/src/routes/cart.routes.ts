import { Router } from "express";
import { CartController } from "../controllers/cart.controller";
import { protect, requireRole } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { addToCartSchema } from "../dtos/order.dto";

const router = Router();
const ctrl = new CartController();

router.use(protect, requireRole("customer"));

router.get("/", ctrl.get);
router.post("/", validate(addToCartSchema), ctrl.add);
router.patch("/:medicineId", ctrl.updateQty);
router.delete("/:medicineId", ctrl.remove);
router.delete("/", ctrl.clear);

export default router;