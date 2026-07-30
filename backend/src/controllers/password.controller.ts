import {
  type Response,
} from "express";

import {
  PasswordService,
  type PasswordRequestMeta,
} from "../services/password.service";

import {
  asyncHandler,
} from "../utils/asyncHandler";

import {
  ok,
} from "../utils/apiResponse";

import {
  type AuthRequest,
} from "../middlewares/auth.middleware";

import {
  accessCookieOptions,
  refreshCookieOptions,
} from "../utils/token";

const service =
  new PasswordService();

const metaOf = (
  req: AuthRequest
): PasswordRequestMeta => {
  return {
    ip: req.ip,
    userAgent:
      req.headers["user-agent"],
  };
};

const clearAuthenticationCookies = (
  res: Response
): void => {
  res.clearCookie(
    "accessToken",
    {
      path:
        accessCookieOptions.path,
    }
  );

  res.clearCookie(
    "refreshToken",
    {
      path:
        refreshCookieOptions.path,
    }
  );
};

export class PasswordController {
  changePassword =
    asyncHandler(
      async (
        req: AuthRequest,
        res: Response
      ) => {
        await service.changePassword(
          req.user!.id,
          req.body,
          metaOf(req)
        );

        clearAuthenticationCookies(
          res
        );

        return ok(
          res,
          {
            signedOut: true,
          },
          "Password changed successfully. Sign in again with your new password."
        );
      }
    );
}