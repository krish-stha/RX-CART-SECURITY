import crypto from "crypto";
import argon2 from "argon2";
import { Types } from "mongoose";
import {
  UserModel,
  IUser,
  hashPassword,
  ARGON2_OPTIONS,
} from "../models/user.model";
import { logAudit } from "../models/audit.model";
import { ApiError } from "../utils/apiError";
import {
  signAccessToken,
  signRefreshToken,
  signMfaToken,
  verifyRefreshToken,
  verifyMfaToken,
  hashJti,
} from "../utils/token";
import { verifyMfaCode } from "./mfa.service";
import { RegisterDTO, LoginDTO } from "../dtos/auth.dto";
import { env } from "../config/env";

/* ---------- Brute-force policy ---------- */
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const MAX_SESSIONS_PER_USER = 5;

/* ---------- Timing-attack defense ---------- */
let DUMMY_HASH = "";
argon2
  .hash("timing-equalizer-" + crypto.randomBytes(8).toString("hex"), ARGON2_OPTIONS)
  .then((h) => (DUMMY_HASH = h))
  .catch(() => undefined);

/* ---------- Helpers ---------- */

export interface RequestMeta {
  ip?: string;
  userAgent?: string;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: string;
  mfaEnabled: boolean;
  avatar?: string;
}

export const toSafeUser = (user: IUser): SafeUser => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  mfaEnabled: user.mfa?.enabled ?? false,
  avatar: user.avatar,
});

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export type LoginResult =
  | { status: "ok"; user: SafeUser; tokens: TokenPair }
  | { status: "mfa_required"; mfaToken: string };

const issueTokens = async (user: IUser, meta: RequestMeta): Promise<TokenPair> => {
  const jti = crypto.randomUUID();
  const expiresAt = new Date(
    Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  user.sessions.push({
    jtiHash: hashJti(jti),
    expiresAt,
    createdAt: new Date(),
    ip: meta.ip,
    userAgent: meta.userAgent,
  });

  if (user.sessions.length > MAX_SESSIONS_PER_USER) {
    user.sessions = user.sessions.slice(-MAX_SESSIONS_PER_USER);
  }

  await user.save();

  return {
    accessToken: signAccessToken(user._id.toString(), user.role),
    refreshToken: signRefreshToken(user._id.toString(), jti),
  };
};

/** Shared failure bookkeeping: bump the counter, lock at the threshold. */
const registerFailedAttempt = async (user: IUser, meta: RequestMeta) => {
  user.failedLoginAttempts += 1;
  if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
    user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
    user.failedLoginAttempts = 0;
    logAudit({
      user: user._id,
      email: user.email,
      action: "ACCOUNT_LOCKED",
      ip: meta.ip,
      userAgent: meta.userAgent,
      detail: `Locked for ${LOCK_MINUTES} minutes`,
    });
  }
  await user.save();
};

const assertNotLocked = (user: IUser, meta: RequestMeta) => {
  if (user.lockUntil && user.lockUntil > new Date()) {
    logAudit({
      user: user._id,
      email: user.email,
      action: "LOCKED_LOGIN_ATTEMPT",
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    throw new ApiError(
      423,
      "Account temporarily locked due to repeated failed logins. Try again later."
    );
  }
};

/* ---------- Service ---------- */

export class AuthService {
  async register(dto: RegisterDTO, meta: RequestMeta): Promise<SafeUser> {
    const passwordHash = await hashPassword(dto.password);

    const user = await UserModel.create({
      name: dto.name,
      email: dto.email,
      passwordHash,
      // role is ALWAYS "customer" , never client-assignable
    });

    logAudit({
      user: user._id,
      email: user.email,
      action: "REGISTER",
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return toSafeUser(user);
  }

  /** Phase 1: password. If MFA is enabled, returns a 5-minute pending
   *  token instead of a session , no cookies are set yet. */
  async login(dto: LoginDTO, meta: RequestMeta): Promise<LoginResult> {
    const user = await UserModel.findOne({ email: dto.email }).select(
      "+passwordHash +sessions"
    );

    if (user) assertNotLocked(user, meta);

    const validPassword = user
      ? await user.verifyPassword(dto.password)
      : await argon2.verify(DUMMY_HASH, dto.password).catch(() => false);

    if (!user || !validPassword) {
      if (user) await registerFailedAttempt(user, meta);
      logAudit({
        email: dto.email,
        action: "LOGIN_FAIL",
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      throw ApiError.unauthorized("Invalid email or password");
    }

    // Password OK, MFA on → hand over to phase 2
    if (user.mfa.enabled) {
      return {
        status: "mfa_required",
        mfaToken: signMfaToken(user._id.toString()),
      };
    }

    // Password OK, no MFA → full session now
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    const tokens = await issueTokens(user, meta);

    logAudit({
      user: user._id,
      email: user.email,
      action: "LOGIN_SUCCESS",
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return { status: "ok", user: toSafeUser(user), tokens };
  }

  /** Phase 2: the MFA-pending token + a TOTP or backup code → real session. */
  async completeMfaLogin(
    mfaToken: string,
    code: string,
    meta: RequestMeta
  ): Promise<{ user: SafeUser; tokens: TokenPair }> {
    let payload;
    try {
      payload = verifyMfaToken(mfaToken);
    } catch {
      throw ApiError.unauthorized("MFA session expired. Please log in again.");
    }
    if (!payload.sub) {
      throw ApiError.unauthorized("MFA session expired. Please log in again.");
    }

    const user = await UserModel.findById(payload.sub).select(
      "+sessions +mfa.secret +mfa.backupCodes"
    );
    if (!user || !user.mfa.enabled) {
      throw ApiError.unauthorized("MFA session expired. Please log in again.");
    }

    assertNotLocked(user, meta);

    const { valid, usedBackupCode } = await verifyMfaCode(user, code);

    if (!valid) {
      await registerFailedAttempt(user, meta);
      logAudit({
        user: user._id,
        email: user.email,
        action: "MFA_FAIL",
        ip: meta.ip,
        userAgent: meta.userAgent,
        detail: "Login verification failed",
      });
      throw ApiError.unauthorized("Invalid verification code");
    }

    if (usedBackupCode) {
      logAudit({
        user: user._id,
        email: user.email,
        action: "MFA_BACKUP_CODE_USED",
        ip: meta.ip,
        userAgent: meta.userAgent,
        detail: `${user.mfa.backupCodes.length} backup codes remaining`,
      });
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    const tokens = await issueTokens(user, meta); // also persists burned backup code

    logAudit({
      user: user._id,
      email: user.email,
      action: "MFA_SUCCESS",
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    logAudit({
      user: user._id,
      email: user.email,
      action: "LOGIN_SUCCESS",
      ip: meta.ip,
      userAgent: meta.userAgent,
      detail: "Via MFA",
    });

    return { user: toSafeUser(user), tokens };
  }

  async refresh(
    refreshToken: string,
    meta: RequestMeta
  ): Promise<{ user: SafeUser; tokens: TokenPair }> {
    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw ApiError.unauthorized("Session expired or invalid");
    }
    if (!payload.sub || !payload.jti) {
      throw ApiError.unauthorized("Session expired or invalid");
    }

    const user = await UserModel.findById(payload.sub).select("+sessions");
    if (!user) throw ApiError.unauthorized("Session expired or invalid");

    const presentedHash = hashJti(payload.jti);
    const session = user.sessions.find((s) => s.jtiHash === presentedHash);

    if (!session) {
      user.sessions = [];
      await user.save();
      logAudit({
        user: user._id,
        email: user.email,
        action: "TOKEN_REUSE_DETECTED",
        ip: meta.ip,
        userAgent: meta.userAgent,
        detail: "All sessions revoked",
      });
      throw ApiError.unauthorized("Session invalid. Please log in again.");
    }

    if (session.expiresAt < new Date()) {
      user.sessions = user.sessions.filter((s) => s.jtiHash !== presentedHash);
      await user.save();
      throw ApiError.unauthorized("Session expired. Please log in again.");
    }

    user.sessions = user.sessions.filter((s) => s.jtiHash !== presentedHash);
    const tokens = await issueTokens(user, meta);

    logAudit({
      user: user._id,
      email: user.email,
      action: "TOKEN_REFRESH",
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return { user: toSafeUser(user), tokens };
  }

  async logout(refreshToken: string | undefined, meta: RequestMeta): Promise<void> {
    if (!refreshToken) return;
    try {
      const payload = verifyRefreshToken(refreshToken);
      if (!payload.sub || !payload.jti) return;

      const user = await UserModel.findById(payload.sub).select("+sessions");
      if (!user) return;

      const presentedHash = hashJti(payload.jti);
      user.sessions = user.sessions.filter((s) => s.jtiHash !== presentedHash);
      await user.save();

      logAudit({
        user: user._id,
        email: user.email,
        action: "LOGOUT",
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
    } catch {
      // Invalid token on logout is fine , cookies get cleared regardless.
    }
  }

  async getById(id: string): Promise<SafeUser> {
    if (!Types.ObjectId.isValid(id)) throw ApiError.unauthorized();
    const user = await UserModel.findById(id);
    if (!user) throw ApiError.unauthorized();
    return toSafeUser(user);
  }
}