import { Router } from "express";
import { CatalogController } from "../controllers/catalog.controller";
import { validateQuery } from "../middlewares/validate.middleware";
import { listMedicinesQuery } from "../dtos/catalog.dto";

const router = Router();
const ctrl = new CatalogController();

// Public  guests can browse the catalog
router.get("/categories", ctrl.listCategories);
router.get("/medicines", validateQuery(listMedicinesQuery), ctrl.listMedicines);
router.get("/medicines/:slug", ctrl.getMedicine);

export default router;