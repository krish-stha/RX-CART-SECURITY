import {
  type Request,
  type Response,
  type NextFunction,
} from "express";

import {
  UserModel,
  type UserRole,
} from "../models/user.model";

import { ApiError } from "../utils/apiError";
import { verifyAccessToken } from "../utils/token";

export interface AuthUser {
  id: string;
  role: UserRole;
  passwordExpired: boolean;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

const PASSWORD_EXPIRY_ALLOWED_PATHS = new Set([
  "/api/auth/me",
  "/api/auth/logout",
  "/api/users/me/password",
]);

const isPasswordExpiryAllowedPath = (
  req: Request
): boolean => {
  return PASSWORD_EXPIRY_ALLOWED_PATHS.has(
    req.originalUrl.split("?")[0]
  );
};

export const protect = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  const bearer = req.headers.authorization;

  const token =
    (req.cookies?.accessToken as
      | string
      | undefined) ??
    (bearer?.startsWith("Bearer ")
      ? bearer.slice(7)
      : undefined);

  if (!token) {
    next(ApiError.unauthorized());
    return;
  }

  try {
    const payload = verifyAccessToken(token);

    if (!payload.sub) {
      next(ApiError.unauthorized());
      return;
    }

    const user = await UserModel.findById(
      payload.sub
    ).select("role passwordExpiresAt");

    if (!user) {
      next(ApiError.unauthorized());
      return;
    }

    const passwordExpired =
      user.isPasswordExpired();

    req.user = {
      id: user._id.toString(),
      role: user.role,
      passwordExpired,
    };

    if (
      passwordExpired &&
      !isPasswordExpiryAllowedPath(req)
    ) {
      next(
        new ApiError(
          403,
          "Your password has expired. Change it before continuing."
        )
      );
      return;
    }

    next();
  } catch {
    next(
      ApiError.unauthorized(
        "Session expired or invalid"
      )
    );
  }
};

export const requireRole =
  (...roles: UserRole[]) =>
  (
    req: AuthRequest,
    _res: Response,
    next: NextFunction
  ): void => {
    if (!req.user) {
      next(ApiError.unauthorized());
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(ApiError.forbidden());
      return;
    }

    next();
  };
