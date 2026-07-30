import { Response } from "express";

import {
  AuthService,
  type RequestMeta,
} from "../services/auth.service";

import {
  PasswordResetService,
} from "../services/passwordReset.service";

import { asyncHandler } from "../utils/asyncHandler";
import { created, ok } from "../utils/apiResponse";

import { type AuthRequest } from "../middlewares/auth.middleware";

import {
  accessCookieOptions,
  refreshCookieOptions,
} from "../utils/token";
import {
  createCsrfToken,
  csrfCookieName,
  csrfCookieOptions,
} from "../utils/csrf";

import {
  createCaptchaChallenge,
  verifyCaptcha,
} from "../utils/captcha";

const service = new AuthService();
const passwordResetService =
  new PasswordResetService();

const metaOf = (
  req: AuthRequest
): RequestMeta => ({
  ip: req.ip,
  userAgent: req.headers["user-agent"],
});

const setAuthCookies = (
  res: Response,
  tokens: {
    accessToken: string;
    refreshToken: string;
  }
): void => {
  res.cookie(
    "accessToken",
    tokens.accessToken,
    accessCookieOptions
  );

  res.cookie(
    "refreshToken",
    tokens.refreshToken,
    refreshCookieOptions
  );
  res.cookie(
    csrfCookieName,
    createCsrfToken(
      tokens.accessToken
    ),
    csrfCookieOptions
  );
};

const clearAuthCookies = (
  res: Response
): void => {
  res.clearCookie("accessToken", {
    path: accessCookieOptions.path,
  });

  res.clearCookie("refreshToken", {
    path: refreshCookieOptions.path,
  });
  res.clearCookie(
    csrfCookieName,
    {
      path:
        csrfCookieOptions.path,
    }
  );
};

export class AuthController {
  captcha = asyncHandler(
    async (
      req: AuthRequest,
      res: Response
    ) => {
      const challenge =
        await createCaptchaChallenge(
          req.ip
        );

      res.setHeader(
        "Cache-Control",
        "no-store, no-cache, must-revalidate, private"
      );

      res.setHeader(
        "Pragma",
        "no-cache"
      );

      res.setHeader("Expires", "0");

      return ok(
        res,
        challenge,
        "Security question created"
      );
    }
  );

  register = asyncHandler(
    async (
      req: AuthRequest,
      res: Response
    ) => {
      const user =
        await service.register(
          req.body,
          metaOf(req)
        );

      return created(
        res,
        { user },
        "Account created. Please log in."
      );
    }
  );

  forgotPassword = asyncHandler(
    async (
      req: AuthRequest,
      res: Response
    ) => {
      const message =
        await passwordResetService.requestReset(
          req.body,
          metaOf(req)
        );

      return ok(
        res,
        null,
        message
      );
    }
  );

  resetPassword = asyncHandler(
    async (
      req: AuthRequest,
      res: Response
    ) => {
      await passwordResetService.resetPassword(
        req.body,
        metaOf(req)
      );

      clearAuthCookies(res);

      return ok(
        res,
        null,
        "Password reset successfully. Sign in with your new password."
      );
    }
  );

  login = asyncHandler(
    async (
      req: AuthRequest,
      res: Response
    ) => {
      const captchaRequired =
        await service.isCaptchaRequired(
          req.body.email
        );

      if (captchaRequired) {
        await verifyCaptcha(
          req.body.captchaId,
          req.body.captchaAnswer,
          req.ip
        );
      }

      const result =
        await service.login(
          req.body,
          metaOf(req)
        );

      if (
        result.status ===
        "mfa_required"
      ) {
        return ok(
          res,
          {
            mfaRequired: true,
            mfaToken:
              result.mfaToken,
          },
          "Enter the code from your authenticator app"
        );
      }

      setAuthCookies(
        res,
        result.tokens
      );

      return ok(
        res,
        {
          user: result.user,
        },
        "Logged in"
      );
    }
  );

  loginMfa = asyncHandler(
    async (
      req: AuthRequest,
      res: Response
    ) => {
      const {
        user,
        tokens,
      } =
        await service.completeMfaLogin(
          req.body.mfaToken,
          req.body.code,
          metaOf(req)
        );

      setAuthCookies(res, tokens);

      return ok(
        res,
        {
          user,
        },
        "Logged in"
      );
    }
  );

  refresh = asyncHandler(
    async (
      req: AuthRequest,
      res: Response
    ) => {
      const token =
        req.cookies?.refreshToken as
          | string
          | undefined;

      const {
        user,
        tokens,
      } = await service.refresh(
        token ?? "",
        metaOf(req)
      );

      setAuthCookies(res, tokens);

      return ok(
        res,
        {
          user,
        },
        "Session refreshed"
      );
    }
  );

  logout = asyncHandler(
    async (
      req: AuthRequest,
      res: Response
    ) => {
      const token =
        req.cookies?.refreshToken as
          | string
          | undefined;

      await service.logout(
        token,
        metaOf(req)
      );

      clearAuthCookies(res);

      return ok(
        res,
        null,
        "Logged out"
      );
    }
  );

  me = asyncHandler(
    async (
      req: AuthRequest,
      res: Response
    ) => {
      const user =
        await service.getById(
          req.user!.id
        );

      return ok(res, {
        user,
      });
    }
  );
}

