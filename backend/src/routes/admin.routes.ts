import { Router } from "express";
import { CatalogController } from "../controllers/catalog.controller";
import { AdminController } from "../controllers/admin.controller";
import { AnalyticsController } from "../controllers/analytics.controller";
import { protect, requireRole } from "../middlewares/auth.middleware";
import { validate, validateQuery } from "../middlewares/validate.middleware";
import {
  createMedicineSchema,
  updateMedicineSchema,
  categorySchema,
  changeRoleSchema,
  listMedicinesQuery,
} from "../dtos/catalog.dto";

const router = Router();
const catalog = new CatalogController();
const admin = new AdminController();
const analytics = new AnalyticsController();

router.use(protect, requireRole("admin"));

router.get("/overview", analytics.overview);

router.get("/medicines", validateQuery(listMedicinesQuery), catalog.adminListMedicines);
router.post("/medicines", validate(createMedicineSchema), catalog.createMedicine);
router.patch("/medicines/:id", validate(updateMedicineSchema), catalog.updateMedicine);
router.patch("/medicines/:id/active", catalog.setActive);

router.post("/categories", validate(categorySchema), catalog.createCategory);
router.patch("/categories/:id", validate(categorySchema), catalog.updateCategory);
router.delete("/categories/:id", catalog.deleteCategory);

router.get("/users", validateQuery(listMedicinesQuery), admin.listUsers);
router.patch("/users/:id/role", validate(changeRoleSchema), admin.changeRole);

export default router;