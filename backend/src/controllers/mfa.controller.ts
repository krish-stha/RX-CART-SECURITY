import { Response } from "express";
import { MfaService } from "../services/mfa.service";
import { AuthService, RequestMeta } from "../services/auth.service";
import { asyncHandler } from "../utils/asyncHandler";
import { ok } from "../utils/apiResponse";
import { AuthRequest } from "../middlewares/auth.middleware";
import { accessCookieOptions, refreshCookieOptions } from "../utils/token";
import { Request } from "express";

const service = new MfaService();
const authService = new AuthService();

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

  // Public endpoint — user has a short-lived mfaToken from login phase 1
  // No protect middleware — they are not logged in yet
  verify = asyncHandler(async (req: Request, res: Response) => {
    const meta: RequestMeta = {
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    };

    const result = await authService.completeMfaLogin(
      req.body.mfaToken,
      req.body.code,
      meta
    );

    // Set the same cookies as a normal login
    res.cookie("accessToken", result.tokens.accessToken, accessCookieOptions);
    res.cookie("refreshToken", result.tokens.refreshToken, refreshCookieOptions);

    return ok(res, { user: result.user }, "Login successful");
  });
}