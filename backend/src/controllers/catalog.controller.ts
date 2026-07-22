import { Response } from "express";
import { CatalogService } from "../services/catalog.service";
import { asyncHandler } from "../utils/asyncHandler";
import { ok, created } from "../utils/apiResponse";
import { AuthRequest } from "../middlewares/auth.middleware";

const service = new CatalogService();

export class CatalogController {
  listCategories = asyncHandler(async (_req: AuthRequest, res: Response) => {
    const categories = await service.listCategories();
    return ok(res, { categories });
  });

  listMedicines = asyncHandler(async (_req: AuthRequest, res: Response) => {
    const result = await service.listMedicines(res.locals.query);
    return ok(res, result);
  });

  getMedicine = asyncHandler(async (req: AuthRequest, res: Response) => {
    const medicine = await service.getMedicineBySlug(req.params.slug);
    return ok(res, { medicine });
  });

  adminListMedicines = asyncHandler(async (_req: AuthRequest, res: Response) => {
    const result = await service.adminListMedicines(res.locals.query);
    return ok(res, result);
  });

  createMedicine = asyncHandler(async (req: AuthRequest, res: Response) => {
    const medicine = await service.createMedicine(req.body);
    return created(res, { medicine }, "Medicine created");
  });

  updateMedicine = asyncHandler(async (req: AuthRequest, res: Response) => {
    const medicine = await service.updateMedicine(req.params.id, req.body);
    return ok(res, { medicine }, "Medicine updated");
  });

  setActive = asyncHandler(async (req: AuthRequest, res: Response) => {
    const isActive = req.body?.isActive !== false;
    const medicine = await service.setMedicineActive(req.params.id, isActive);
    return ok(
      res,
      { medicine },
      isActive ? "Medicine activated" : "Medicine deactivated"
    );
  });

  createCategory = asyncHandler(async (req: AuthRequest, res: Response) => {
    const category = await service.createCategory(req.body);
    return created(res, { category }, "Category created");
  });

  updateCategory = asyncHandler(async (req: AuthRequest, res: Response) => {
    const category = await service.updateCategory(req.params.id, req.body);
    return ok(res, { category }, "Category updated");
  });

  deleteCategory = asyncHandler(async (req: AuthRequest, res: Response) => {
    await service.deleteCategory(req.params.id);
    return ok(res, null, "Category deleted");
  });
}