import { Response } from "express";
import { AdminService } from "../services/admin.service";
import { asyncHandler } from "../utils/asyncHandler";
import { ok } from "../utils/apiResponse";
import { AuthRequest } from "../middlewares/auth.middleware";

const service = new AdminService();

export class AdminController {
  listUsers = asyncHandler(async (_req: AuthRequest, res: Response) => {
    const q = res.locals.query as { page: number; limit: number };
    const result = await service.listUsers(q.page, q.limit);
    return ok(res, result);
  });

  changeRole = asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await service.changeRole(
      req.user!.id,
      req.params.id,
      req.body.role,
      { ip: req.ip, userAgent: req.headers["user-agent"] }
    );
    return ok(res, { user: result }, "Role updated");
  });
}