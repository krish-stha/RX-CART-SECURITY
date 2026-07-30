import {
  type Request,
  type Response,
  type NextFunction,
} from "express";

import { env } from "../config/env";
import { ApiError } from "../utils/apiError";

import {
  csrfCookieName,
  verifyCsrfToken,
} from "../utils/csrf";

const SAFE_METHODS = new Set([
  "GET",
  "HEAD",
  "OPTIONS",
]);

/*
 * These routes do not yet have an authenticated access-token cookie.
 * They still require a trusted Origin/Referer for unsafe browser requests.
 */
const ORIGIN_ONLY_PATHS = new Set([
  "/api/auth/register",
  "/api/auth/login",
  "/api/auth/login/mfa",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/auth/refresh",
  "/api/auth/logout",
  "/api/mfa/verify",
  "/api/contact",
]);

const normalizeOrigin = (
  value: string
): string => {
  const parsed = new URL(value);

  return `${parsed.protocol}//${parsed.host}`;
};

const trustedOrigin =
  normalizeOrigin(env.CLIENT_URL);

const getRequestPath = (
  req: Request
): string => {
  return req.originalUrl.split("?")[0];
};

const getPresentedOrigin = (
  req: Request
): string | undefined => {
  const origin = req.get("origin");

  if (origin) {
    return origin;
  }

  const referer = req.get("referer");

  if (!referer) {
    return undefined;
  }

  try {
    return normalizeOrigin(referer);
  } catch {
    return undefined;
  }
};

const assertTrustedOrigin = (
  req: Request
): void => {
  const presented =
    getPresentedOrigin(req);

  if (!presented) {
    throw new ApiError(
      403,
      "Request origin could not be verified"
    );
  }

  let normalized: string;

  try {
    normalized =
      normalizeOrigin(presented);
  } catch {
    throw new ApiError(
      403,
      "Request origin is invalid"
    );
  }

  if (normalized !== trustedOrigin) {
    throw new ApiError(
      403,
      "Request origin is not trusted"
    );
  }
};

export const csrfProtection = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  try {
    assertTrustedOrigin(req);

    if (
      ORIGIN_ONLY_PATHS.has(
        getRequestPath(req)
      )
    ) {
      next();
      return;
    }

    const accessToken =
      req.cookies?.accessToken as
        | string
        | undefined;

    const cookieToken =
      req.cookies?.[csrfCookieName] as
        | string
        | undefined;

    const headerToken =
      req.get("x-csrf-token");

    if (
      !accessToken ||
      !cookieToken ||
      !headerToken ||
      cookieToken !== headerToken ||
      !verifyCsrfToken(
        cookieToken,
        accessToken
      )
    ) {
      throw new ApiError(
        403,
        "CSRF verification failed"
      );
    }

    next();
  } catch (error) {
    next(error);
  }
};
