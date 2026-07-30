import type { Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { ok } from "../utils/apiResponse";
import type { AuthRequest } from "../middlewares/auth.middleware";
import { IpAccessService } from "../services/ipAccess.service";

const service = new IpAccessService();

const requestMeta = (req: AuthRequest) => ({
  ip: req.ip,
  userAgent: req.headers["user-agent"],
});

export class IpAccessController {
  list = asyncHandler(async (_req: AuthRequest, res: Response) => {
    return ok(res, await service.list(res.locals.query));
  });

  create = asyncHandler(async (req: AuthRequest, res: Response) => {
    const rule = await service.create(
      req.user!.id,
      req.body,
      requestMeta(req)
    );
    return ok(res, { rule }, "IP access rule created");
  });

  update = asyncHandler(async (req: AuthRequest, res: Response) => {
    const rule = await service.update(
      req.user!.id,
      req.params.id,
      req.body,
      requestMeta(req)
    );
    return ok(res, { rule }, "IP access rule updated");
  });

  remove = asyncHandler(async (req: AuthRequest, res: Response) => {
    return ok(
      res,
      await service.remove(req.user!.id, req.params.id, requestMeta(req)),
      "IP access rule deleted"
    );
  });
}