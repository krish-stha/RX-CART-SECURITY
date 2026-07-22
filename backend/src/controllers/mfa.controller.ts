import { Response } from "express";
import { MfaService } from "../services/mfa.service";
import { asyncHandler } from "../utils/asyncHandler";
import { ok } from "../utils/apiResponse";
import { AuthRequest } from "../middlewares/auth.middleware";
import { RequestMeta } from "../services/auth.service";

const service = new MfaService();

const metaOf = (req: AuthRequest): RequestMeta => ({
  ip: req.ip,
  userAgent: req.headers["user-agent"],
});

export class MfaController {
  setup = asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await service.setup(req.user!.id);
    return ok(
      res,
      result,
      "Scan the QR code with your authenticator app, then verify a code."
    );
  });

  verifySetup = asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await service.verifySetup(
      req.user!.id,
      req.body.code,
      metaOf(req)
    );
    return ok(
      res,
      result,
      "MFA enabled. Save these backup codes, they will not be shown again."
    );
  });

  disable = asyncHandler(async (req: AuthRequest, res: Response) => {
    await service.disable(
      req.user!.id,
      req.body.password,
      req.body.code,
      metaOf(req)
    );
    return ok(res, null, "MFA disabled");
  });
}