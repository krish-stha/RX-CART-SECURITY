import { Router } from "express";
import { CatalogController } from "../controllers/catalog.controller";
import { AdminController } from "../controllers/admin.controller";
import { IpAccessController } from "../controllers/ipAccess.controller";
import { SecurityAlertController } from "../controllers/securityAlert.controller";
import { AnalyticsController } from "../controllers/analytics.controller";
import { protect, requireRole } from "../middlewares/auth.middleware";
import { userCsvUpload } from "../middlewares/upload.middleware";
import { validate, validateQuery } from "../middlewares/validate.middleware";
import {
  createMedicineSchema,
  updateMedicineSchema,
  categorySchema,
  changeRoleSchema,
  listMedicinesQuery,
} from "../dtos/catalog.dto";
import {
  createIpAccessRuleSchema,
  updateIpAccessRuleSchema,
  listIpAccessRulesQuery,
} from "../dtos/ipAccess.dto";
import { listSecurityAlertsQuery } from "../dtos/securityAlert.dto";

const router = Router();
const catalog = new CatalogController();
const admin = new AdminController();
const analytics = new AnalyticsController();
const ipAccess = new IpAccessController();
const securityAlerts = new SecurityAlertController();

router.use(protect, requireRole("admin"));

router.get("/overview", analytics.overview);

router.get("/medicines", validateQuery(listMedicinesQuery), catalog.adminListMedicines);
router.post("/medicines", validate(createMedicineSchema), catalog.createMedicine);
router.patch("/medicines/:id", validate(updateMedicineSchema), catalog.updateMedicine);
router.patch("/medicines/:id/active", catalog.setActive);

router.post("/categories", validate(categorySchema), catalog.createCategory);
router.patch("/categories/:id", validate(categorySchema), catalog.updateCategory);
router.delete("/categories/:id", catalog.deleteCategory);

router.get("/users/export", admin.exportUsers);
router.get("/users/import-template", admin.importTemplate);
router.post(
  "/users/import",
  userCsvUpload.single("file"),
  admin.importUsers
);
router.get("/users", validateQuery(listMedicinesQuery), admin.listUsers);
router.patch("/users/:id/role", validate(changeRoleSchema), admin.changeRole);


router.get(
  "/ip-access-rules",
  validateQuery(listIpAccessRulesQuery),
  ipAccess.list
);
router.post(
  "/ip-access-rules",
  validate(createIpAccessRuleSchema),
  ipAccess.create
);
router.patch(
  "/ip-access-rules/:id",
  validate(updateIpAccessRuleSchema),
  ipAccess.update
);
router.delete("/ip-access-rules/:id", ipAccess.remove);

router.get(
  "/security-alerts",
  validateQuery(listSecurityAlertsQuery),
  securityAlerts.list
);
router.patch(
  "/security-alerts/:id/read",
  securityAlerts.markRead
);
router.patch(
  "/security-alerts/:id/dismiss",
  securityAlerts.dismiss
);
export default router;