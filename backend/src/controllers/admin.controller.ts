import { Response } from "express";
import {
  AdminService,
  createImportTemplate,
} from "../services/admin.service";
import { asyncHandler } from "../utils/asyncHandler";
import { ok } from "../utils/apiResponse";
import { ApiError } from "../utils/apiError";
import { AuthRequest } from "../middlewares/auth.middleware";

const service = new AdminService();

const requestMeta = (req: AuthRequest) => ({
  ip: req.ip,
  userAgent: req.headers["user-agent"],
});

export class AdminController {
  listUsers = asyncHandler(async (_req: AuthRequest, res: Response) => {
    const q = res.locals.query as { page: number; limit: number };
    const result = await service.listUsers(q.page, q.limit);
    return ok(res, result);
  });

  exportUsers = asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await service.exportUsers(
      req.user!.id,
      requestMeta(req)
    );

    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="rxcart-users-${stamp}.csv"`
    );
    res.setHeader("X-Exported-Records", String(result.count));
    return res.status(200).send(result.csv);
  });

  importTemplate = asyncHandler(async (_req: AuthRequest, res: Response) => {
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="rxcart-user-import-template.csv"'
    );
    return res.status(200).send(createImportTemplate());
  });

  importUsers = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.file) {
      throw ApiError.badRequest("Attach a CSV file in the 'file' field");
    }

    const updateExisting =
      String(req.body.updateExisting ?? "false").toLowerCase() === "true";

    const result = await service.importUsers(
      req.user!.id,
      req.file.buffer,
      updateExisting,
      requestMeta(req)
    );

    return ok(res, result, "User import completed");
  });

  changeRole = asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await service.changeRole(
      req.user!.id,
      req.params.id,
      req.body.role,
      requestMeta(req)
    );
    return ok(res, { user: result }, "Role updated");
  });
}