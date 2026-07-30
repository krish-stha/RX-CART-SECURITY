import { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/apiError";
import { verifyAccessToken } from "../utils/token";
import { UserRole } from "../models/user.model";

export interface AuthUser {
  id: string;
  role: UserRole;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

/** Requires a valid access token (httpOnly cookie, or Bearer header for API tools). */
export const protect = (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const bearer = req.headers.authorization;
  const token =
    (req.cookies?.accessToken as string | undefined) ??
    (bearer?.startsWith("Bearer ") ? bearer.slice(7) : undefined);

  if (!token) return next(ApiError.unauthorized());

  try {
    const payload = verifyAccessToken(token);
    if (!payload.sub) return next(ApiError.unauthorized());
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch {
    // Expired and tampered tokens get the same message ,no oracle for attackers
    return next(ApiError.unauthorized("Session expired or invalid"));
  }
};

/** Least privilege: allow only the listed roles. Use AFTER protect. */
export const requireRole =
  (...roles: UserRole[]) =>
  (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
    return next();
  };