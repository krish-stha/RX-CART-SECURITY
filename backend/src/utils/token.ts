import jwt, { SignOptions, JwtPayload } from "jsonwebtoken";
import crypto from "crypto";
import { env, isProd } from "../config/env";
import { UserRole } from "../models/user.model";

/* ---------- Access token ---------- */

export const signAccessToken = (userId: string, role: UserRole): string =>
  jwt.sign({ role, purpose: "access" }, env.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: env.ACCESS_TOKEN_TTL as SignOptions["expiresIn"],
  });

export const verifyAccessToken = (
  token: string
): JwtPayload & { role: UserRole } => {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload & {
    role: UserRole;
    purpose?: string;
  };
  if (payload.purpose !== "access") throw new Error("Wrong token purpose");
  return payload;
};

/* ---------- MFA-pending token ---------- */

export const signMfaToken = (userId: string): string =>
  jwt.sign({ purpose: "mfa" }, env.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: "5m",
  });

export const verifyMfaToken = (token: string): JwtPayload => {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload & {
    purpose?: string;
  };
  if (payload.purpose !== "mfa") throw new Error("Wrong token purpose");
  return payload;
};

/* ---------- Document-view token (signed, time-limited URL) ---------- */

export const signDocToken = (docId: string, viewerId: string): string =>
  jwt.sign({ purpose: "doc", docId, viewerId }, env.JWT_ACCESS_SECRET, {
    expiresIn: "5m",
  });

export const verifyDocToken = (
  token: string
): { docId: string; viewerId: string } => {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload & {
    purpose?: string;
    docId?: string;
    viewerId?: string;
  };
  if (payload.purpose !== "doc" || !payload.docId || !payload.viewerId) {
    throw new Error("Wrong token purpose");
  }
  return { docId: payload.docId, viewerId: payload.viewerId };
};

/* ---------- Refresh token ---------- */

export const signRefreshToken = (userId: string, jti: string): string =>
  jwt.sign({}, env.JWT_REFRESH_SECRET, {
    subject: userId,
    jwtid: jti,
    expiresIn: `${env.REFRESH_TOKEN_TTL_DAYS}d` as SignOptions["expiresIn"],
  });

export const verifyRefreshToken = (token: string): JwtPayload =>
  jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtPayload;

export const hashJti = (jti: string): string =>
  crypto.createHash("sha256").update(jti).digest("hex");

/* ---------- Cookie options ---------- */

export const accessCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: "lax" as const,
  maxAge: 15 * 60 * 1000,
  path: "/",
  priority: "high" as const,
};

export const refreshCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: "lax" as const,
  maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  path: "/api/auth",
  priority: "high" as const,
};
