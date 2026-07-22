import { Response } from "express";
import { AuthService, RequestMeta } from "../services/auth.service";
import { asyncHandler } from "../utils/asyncHandler";
import { ok, created } from "../utils/apiResponse";
import { AuthRequest } from "../middlewares/auth.middleware";
import {
  accessCookieOptions,
  refreshCookieOptions,
} from "../utils/token";
import { verifyCaptcha } from "../utils/captcha";

const service = new AuthService();

const metaOf = (req: AuthRequest): RequestMeta => ({
  ip: req.ip,
  userAgent: req.headers["user-agent"],
});

const setAuthCookies = (
  res: Response,
  tokens: { accessToken: string; refreshToken: string }
) => {
  res.cookie("accessToken", tokens.accessToken, accessCookieOptions);
  res.cookie("refreshToken", tokens.refreshToken, refreshCookieOptions);
};

const clearAuthCookies = (res: Response) => {
  res.clearCookie("accessToken", { path: accessCookieOptions.path });
  res.clearCookie("refreshToken", { path: refreshCookieOptions.path });
};

export class AuthController {
  register = asyncHandler(async (req: AuthRequest, res: Response) => {
    await verifyCaptcha(req.body.captchaToken, req.ip);
    const user = await service.register(req.body, metaOf(req));
    return created(res, { user }, "Account created. Please log in.");
  });

  login = asyncHandler(async (req: AuthRequest, res: Response) => {
    await verifyCaptcha(req.body.captchaToken, req.ip);
    const result = await service.login(req.body, metaOf(req));

    if (result.status === "mfa_required") {
      // No cookies yet , the password alone earns nothing but a 5-min pending token
      return ok(
        res,
        { mfaRequired: true, mfaToken: result.mfaToken },
        "Enter the code from your authenticator app"
      );
    }

    setAuthCookies(res, result.tokens);
    return ok(res, { user: result.user }, "Logged in");
  });

  loginMfa = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { user, tokens } = await service.completeMfaLogin(
      req.body.mfaToken,
      req.body.code,
      metaOf(req)
    );
    setAuthCookies(res, tokens);
    return ok(res, { user }, "Logged in");
  });

  refresh = asyncHandler(async (req: AuthRequest, res: Response) => {
    const token = req.cookies?.refreshToken as string | undefined;
    const { user, tokens } = await service.refresh(token ?? "", metaOf(req));
    setAuthCookies(res, tokens);
    return ok(res, { user }, "Session refreshed");
  });

  logout = asyncHandler(async (req: AuthRequest, res: Response) => {
    const token = req.cookies?.refreshToken as string | undefined;
    await service.logout(token, metaOf(req));
    clearAuthCookies(res);
    return ok(res, null, "Logged out");
  });

  me = asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await service.getById(req.user!.id);
    return ok(res, { user });
  });
}