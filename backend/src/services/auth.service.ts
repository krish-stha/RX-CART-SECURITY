import crypto from "crypto";
import argon2 from "argon2";
import { Types } from "mongoose";

import {
  UserModel,
  type IUser,
  hashPassword,
  ARGON2_OPTIONS,
} from "../models/user.model";

import { LoginAttemptModel } from "../models/loginAttempt.model";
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

import {
  type RegisterDTO,
  type LoginDTO,
} from "../dtos/auth.dto";

import { env } from "../config/env";

/* -------------------------------------------------------------------------- */
/* Security policy                                                             */
/* -------------------------------------------------------------------------- */

const CAPTCHA_AFTER_FAILED_ATTEMPTS = 3;

const MAX_FAILED_ATTEMPTS = 5;

const LOCK_MINUTES = 15;

const MAX_SESSIONS_PER_USER = 5;

const GENERIC_LOGIN_ERROR =
  "Invalid email or password";

const CAPTCHA_REQUIRED_ERROR =
  "Additional verification is required. Solve the security question and try again.";

/* -------------------------------------------------------------------------- */
/* Timing-attack defence                                                       */
/* -------------------------------------------------------------------------- */

let DUMMY_HASH = "";

argon2
  .hash(
    `timing-equalizer-${crypto
      .randomBytes(8)
      .toString("hex")}`,
    ARGON2_OPTIONS
  )
  .then((hash) => {
    DUMMY_HASH = hash;
  })
  .catch(() => undefined);

/* -------------------------------------------------------------------------- */
/* Types                                                                       */
/* -------------------------------------------------------------------------- */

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
  passwordExpired: boolean;
  passwordExpiresAt: string;
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export type LoginResult =
  | {
      status: "ok";
      user: SafeUser;
      tokens: TokenPair;
    }
  | {
      status: "mfa_required";
      mfaToken: string;
    };

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

export const toSafeUser = (
  user: IUser
): SafeUser => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  mfaEnabled: user.mfa?.enabled ?? false,
  avatar: user.avatar,
  passwordExpired: user.isPasswordExpired(),
  passwordExpiresAt: user.passwordExpiresAt.toISOString(),
});

const normalizeIdentifier = (
  email: string
): string => {
  return email.trim().toLowerCase();
};

/*
 * Email addresses are not stored in the login-attempt collection.
 *
 * The same normalized email always produces the same HMAC, allowing the
 * application to count attempts without storing the identifier in plain text.
 */
const hashIdentifier = (
  email: string
): string => {
  return crypto
    .createHmac("sha256", env.CAPTCHA_SECRET)
    .update(
      `login-identifier:${normalizeIdentifier(
        email
      )}`
    )
    .digest("hex");
};

const issueTokens = async (
  user: IUser,
  meta: RequestMeta
): Promise<TokenPair> => {
  const jti = crypto.randomUUID();

  const expiresAt = new Date(
    Date.now() +
      env.REFRESH_TOKEN_TTL_DAYS *
        24 *
        60 *
        60 *
        1000
  );

  user.sessions.push({
    jtiHash: hashJti(jti),
    expiresAt,
    createdAt: new Date(),
    ip: meta.ip,
    userAgent: meta.userAgent,
  });

  if (
    user.sessions.length >
    MAX_SESSIONS_PER_USER
  ) {
    user.sessions = user.sessions.slice(
      -MAX_SESSIONS_PER_USER
    );
  }

  await user.save();

  return {
    accessToken: signAccessToken(
      user._id.toString(),
      user.role
    ),

    refreshToken: signRefreshToken(
      user._id.toString(),
      jti
    ),
  };
};

const resetLoginAttempts = async (
  email: string
): Promise<void> => {
  await LoginAttemptModel.deleteOne({
    identifierHash: hashIdentifier(email),
  });
};

const getLoginAttemptRecord = async (
  email: string
) => {
  return LoginAttemptModel.findOne({
    identifierHash: hashIdentifier(email),
  });
};

/*
 * Active lock responses remain generic.
 *
 * Correct and incorrect passwords therefore produce the same result during
 * an active lock.
 */
const assertIdentifierNotLocked = async (
  email: string,
  meta: RequestMeta
): Promise<void> => {
  const attempt =
    await getLoginAttemptRecord(email);

  if (
    !attempt?.lockUntil ||
    attempt.lockUntil.getTime() <= Date.now()
  ) {
    if (
      attempt?.lockUntil &&
      attempt.lockUntil.getTime() <= Date.now()
    ) {
      attempt.failedAttempts = 0;
      attempt.lockUntil = undefined;
      await attempt.save();
    }

    return;
  }

  logAudit({
    email: normalizeIdentifier(email),
    action: "LOCKED_LOGIN_ATTEMPT",
    ip: meta.ip,
    userAgent: meta.userAgent,
  });

  throw ApiError.unauthorized(
    GENERIC_LOGIN_ERROR
  );
};

const recordPasswordFailure = async (
  email: string,
  user: IUser | null,
  meta: RequestMeta
): Promise<never> => {
  const identifierHash =
    hashIdentifier(email);

  const attempt =
    await LoginAttemptModel.findOneAndUpdate(
      {
        identifierHash,
      },
      {
        $inc: {
          failedAttempts: 1,
        },

        $setOnInsert: {
          identifierHash,
        },
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      }
    );

  const failedAttempts =
    attempt.failedAttempts;

  logAudit({
    user: user?._id,
    email: normalizeIdentifier(email),
    action: "LOGIN_FAIL",
    ip: meta.ip,
    userAgent: meta.userAgent,
    detail: `Failed attempt ${failedAttempts}`,
  });

  if (
    failedAttempts >= MAX_FAILED_ATTEMPTS
  ) {
    attempt.lockUntil = new Date(
      Date.now() +
        LOCK_MINUTES * 60 * 1000
    );

    await attempt.save();

    logAudit({
      user: user?._id,
      email: normalizeIdentifier(email),
      action: "ACCOUNT_LOCKED",
      ip: meta.ip,
      userAgent: meta.userAgent,
      detail: `Locked for ${LOCK_MINUTES} minutes`,
    });

    /*
     * Do not reveal that an account exists or that it is locked.
     */
    throw ApiError.unauthorized(
      GENERIC_LOGIN_ERROR
    );
  }

  if (
    failedAttempts >=
    CAPTCHA_AFTER_FAILED_ATTEMPTS
  ) {
    throw new ApiError(
      428,
      CAPTCHA_REQUIRED_ERROR
    );
  }

  throw ApiError.unauthorized(
    GENERIC_LOGIN_ERROR
  );
};

/*
 * MFA continues using the existing user-level counter.
 */
const registerMfaFailure = async (
  user: IUser,
  meta: RequestMeta
): Promise<void> => {
  user.failedLoginAttempts += 1;

  if (
    user.failedLoginAttempts >=
    MAX_FAILED_ATTEMPTS
  ) {
    user.lockUntil = new Date(
      Date.now() +
        LOCK_MINUTES * 60 * 1000
    );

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

const assertMfaNotLocked = (
  user: IUser,
  meta: RequestMeta
): void => {
  if (
    !user.lockUntil ||
    user.lockUntil.getTime() <= Date.now()
  ) {
    return;
  }

  logAudit({
    user: user._id,
    email: user.email,
    action: "LOCKED_LOGIN_ATTEMPT",
    ip: meta.ip,
    userAgent: meta.userAgent,
  });

  throw ApiError.unauthorized(
    GENERIC_LOGIN_ERROR
  );
};

/* -------------------------------------------------------------------------- */
/* Service                                                                     */
/* -------------------------------------------------------------------------- */

export class AuthService {
  async register(
    dto: RegisterDTO,
    meta: RequestMeta
  ): Promise<SafeUser> {
    const passwordHash =
      await hashPassword(dto.password);

    const user = await UserModel.create({
      name: dto.name,
      email: normalizeIdentifier(dto.email),
      passwordHash,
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

  /*
   * Called before password verification to determine whether the request must
   * include a fresh CAPTCHA.
   */
  async isCaptchaRequired(
    email: string
  ): Promise<boolean> {
    const attempt =
      await getLoginAttemptRecord(email);

    if (!attempt) {
      return false;
    }

    if (
      attempt.lockUntil &&
      attempt.lockUntil.getTime() > Date.now()
    ) {
      return false;
    }

    return (
      attempt.failedAttempts >=
      CAPTCHA_AFTER_FAILED_ATTEMPTS
    );
  }

  /*
   * Phase 1: password verification.
   *
   * CAPTCHA enforcement is performed by the controller immediately before
   * this method.
   */
  async login(
    dto: LoginDTO,
    meta: RequestMeta
  ): Promise<LoginResult> {
    const normalizedEmail =
      normalizeIdentifier(dto.email);

    await assertIdentifierNotLocked(
      normalizedEmail,
      meta
    );

    const user = await UserModel.findOne({
      email: normalizedEmail,
    }).select("+passwordHash +sessions");

    const validPassword = user
      ? await user.verifyPassword(dto.password)
      : await argon2
          .verify(DUMMY_HASH, dto.password)
          .catch(() => false);

    if (!user || !validPassword) {
      return recordPasswordFailure(
        normalizedEmail,
        user,
        meta
      );
    }

    /*
     * Correct credentials reset password-failure evidence before MFA.
     */
    await resetLoginAttempts(
      normalizedEmail
    );

    if (user.isPasswordExpired()) {
      logAudit({
        user: user._id,
        email: user.email,
        action: "PASSWORD_EXPIRED",
        ip: meta.ip,
        userAgent: meta.userAgent,
        detail: "Expired password detected during login",
      });
    }

    if (user.mfa.enabled) {
      return {
        status: "mfa_required",

        mfaToken: signMfaToken(
          user._id.toString()
        ),
      };
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;

    const tokens = await issueTokens(
      user,
      meta
    );

    logAudit({
      user: user._id,
      email: user.email,
      action: "LOGIN_SUCCESS",
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return {
      status: "ok",
      user: toSafeUser(user),
      tokens,
    };
  }

  async completeMfaLogin(
    mfaToken: string,
    code: string,
    meta: RequestMeta
  ): Promise<{
    user: SafeUser;
    tokens: TokenPair;
  }> {
    let payload;

    try {
      payload = verifyMfaToken(mfaToken);
    } catch {
      throw ApiError.unauthorized(
        "MFA session expired. Please log in again."
      );
    }

    if (!payload.sub) {
      throw ApiError.unauthorized(
        "MFA session expired. Please log in again."
      );
    }

    const user =
      await UserModel.findById(
        payload.sub
      ).select(
        "+sessions +mfa.secret +mfa.backupCodes"
      );

    if (
      !user ||
      !user.mfa.enabled
    ) {
      throw ApiError.unauthorized(
        "MFA session expired. Please log in again."
      );
    }

    assertMfaNotLocked(user, meta);

    if (user.isPasswordExpired()) {
      logAudit({
        user: user._id,
        email: user.email,
        action: "PASSWORD_EXPIRED",
        ip: meta.ip,
        userAgent: meta.userAgent,
        detail: "Expired password detected after MFA verification",
      });
    }

    const {
      valid,
      usedBackupCode,
    } = await verifyMfaCode(user, code);

    if (!valid) {
      await registerMfaFailure(
        user,
        meta
      );

      logAudit({
        user: user._id,
        email: user.email,
        action: "MFA_FAIL",
        ip: meta.ip,
        userAgent: meta.userAgent,
        detail:
          "Login verification failed",
      });

      throw ApiError.unauthorized(
        "Invalid verification code"
      );
    }

    if (usedBackupCode) {
      logAudit({
        user: user._id,
        email: user.email,
        action:
          "MFA_BACKUP_CODE_USED",
        ip: meta.ip,
        userAgent: meta.userAgent,
        detail: `${user.mfa.backupCodes.length} backup codes remaining`,
      });
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;

    await resetLoginAttempts(
      user.email
    );

    const tokens = await issueTokens(
      user,
      meta
    );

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

    return {
      user: toSafeUser(user),
      tokens,
    };
  }

  async refresh(
    refreshToken: string,
    meta: RequestMeta
  ): Promise<{
    user: SafeUser;
    tokens: TokenPair;
  }> {
    let payload;

    try {
      payload =
        verifyRefreshToken(refreshToken);
    } catch {
      throw ApiError.unauthorized(
        "Session expired or invalid"
      );
    }

    if (
      !payload.sub ||
      !payload.jti
    ) {
      throw ApiError.unauthorized(
        "Session expired or invalid"
      );
    }

    const user =
      await UserModel.findById(
        payload.sub
      ).select("+sessions");

    if (!user) {
      throw ApiError.unauthorized(
        "Session expired or invalid"
      );
    }

    const presentedHash =
      hashJti(payload.jti);

    const session = user.sessions.find(
      (currentSession) =>
        currentSession.jtiHash ===
        presentedHash
    );

    if (!session) {
      user.sessions = [];

      await user.save();

      logAudit({
        user: user._id,
        email: user.email,
        action:
          "TOKEN_REUSE_DETECTED",
        ip: meta.ip,
        userAgent: meta.userAgent,
        detail:
          "All sessions revoked",
      });

      throw ApiError.unauthorized(
        "Session invalid. Please log in again."
      );
    }

    if (
      session.expiresAt.getTime() <
      Date.now()
    ) {
      user.sessions =
        user.sessions.filter(
          (currentSession) =>
            currentSession.jtiHash !==
            presentedHash
        );

      await user.save();

      throw ApiError.unauthorized(
        "Session expired. Please log in again."
      );
    }

    user.sessions =
      user.sessions.filter(
        (currentSession) =>
          currentSession.jtiHash !==
          presentedHash
      );

    const tokens = await issueTokens(
      user,
      meta
    );

    logAudit({
      user: user._id,
      email: user.email,
      action: "TOKEN_REFRESH",
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return {
      user: toSafeUser(user),
      tokens,
    };
  }

  async logout(
    refreshToken: string | undefined,
    meta: RequestMeta
  ): Promise<void> {
    if (!refreshToken) {
      return;
    }

    try {
      const payload =
        verifyRefreshToken(refreshToken);

      if (
        !payload.sub ||
        !payload.jti
      ) {
        return;
      }

      const user =
        await UserModel.findById(
          payload.sub
        ).select("+sessions");

      if (!user) {
        return;
      }

      const presentedHash =
        hashJti(payload.jti);

      user.sessions =
        user.sessions.filter(
          (currentSession) =>
            currentSession.jtiHash !==
            presentedHash
        );

      await user.save();

      logAudit({
        user: user._id,
        email: user.email,
        action: "LOGOUT",
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
    } catch {
      /*
       * Invalid logout tokens are ignored because cookies are still cleared.
       */
    }
  }

  async getById(
    id: string
  ): Promise<SafeUser> {
    if (!Types.ObjectId.isValid(id)) {
      throw ApiError.unauthorized();
    }

    const user =
      await UserModel.findById(id);

    if (!user) {
      throw ApiError.unauthorized();
    }

    return toSafeUser(user);
  }
}