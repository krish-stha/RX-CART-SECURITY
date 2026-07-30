import crypto from "crypto";
import argon2 from "argon2";

import {
  UserModel,
  hashPassword,
  getPasswordExpiryDate,
} from "../models/user.model";

import {
  PasswordResetTokenModel,
} from "../models/passwordResetToken.model";

import {
  PasswordHistoryModel,
} from "../models/passwordHistory.model";
import {
  LoginAttemptModel,
} from "../models/loginAttempt.model";

import {
  logAudit,
} from "../models/audit.model";

import {
  ApiError,
} from "../utils/apiError";

import {
  validatePasswordPolicy,
} from "../utils/passwordPolicy";

import {
  sendPasswordResetEmail,
} from "./email.service";

import {
  env,
} from "../config/env";

import {
  type ForgotPasswordDTO,
  type ResetPasswordDTO,
} from "../dtos/passwordReset.dto";

export interface PasswordResetRequestMeta {
  ip?: string;
  userAgent?: string;
}

const RESET_TOKEN_TTL_MINUTES = 15;
const PASSWORD_HISTORY_LIMIT = 5;

const normalizeEmail = (
  email: string
): string => {
  return email.trim().toLowerCase();
};
const hashLoginIdentifier = (
  email: string
): string => {
  return crypto
    .createHmac(
      "sha256",
      env.CAPTCHA_SECRET
    )
    .update(
      `login-identifier:${normalizeEmail(
        email
      )}`
    )
    .digest("hex");
};

const hashResetToken = (
  token: string
): string => {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
};

const genericForgotPasswordMessage =
  "If an account exists for that email, a password reset link has been sent.";

export class PasswordResetService {
  async requestReset(
    dto: ForgotPasswordDTO,
    meta: PasswordResetRequestMeta
  ): Promise<string> {
    const email =
      normalizeEmail(dto.email);

    const user =
      await UserModel.findOne({
        email,
      });

    if (!user) {
      return genericForgotPasswordMessage;
    }

    await PasswordResetTokenModel.deleteMany({
      user: user._id,
    });

    const rawToken =
      crypto
        .randomBytes(32)
        .toString("hex");

    const tokenHash =
      hashResetToken(rawToken);

    const expiresAt =
      new Date(
        Date.now() +
          RESET_TOKEN_TTL_MINUTES *
            60 *
            1000
      );

    await PasswordResetTokenModel.create({
      user: user._id,
      tokenHash,
      expiresAt,
    });

    const resetUrl =
      `${env.CLIENT_URL}/reset-password?token=${rawToken}`;

    try {
      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl,
      });
    } catch (error) {
      await PasswordResetTokenModel.deleteMany({
        user: user._id,
      });

      console.error(
        "Password reset email failed:",
        error
      );

      return genericForgotPasswordMessage;
    }

    logAudit({
      user: user._id,
      email: user.email,
      action:
        "PASSWORD_RESET_REQUESTED",
      ip: meta.ip,
      userAgent:
        meta.userAgent,
      detail:
        "Password reset email issued",
    });

    return genericForgotPasswordMessage;
  }

  async resetPassword(
    dto: ResetPasswordDTO,
    meta: PasswordResetRequestMeta
  ): Promise<void> {
    const tokenHash =
      hashResetToken(dto.token);

    const resetToken =
      await PasswordResetTokenModel.findOne({
        tokenHash,
        expiresAt: {
          $gt: new Date(),
        },
      }).select("+tokenHash");

    if (!resetToken) {
      throw ApiError.badRequest(
        "This password reset link is invalid or has expired"
      );
    }

    const user =
      await UserModel.findById(
        resetToken.user
      ).select(
        "+passwordHash +sessions"
      );

    if (!user) {
      await PasswordResetTokenModel.deleteOne({
        _id: resetToken._id,
      });

      throw ApiError.badRequest(
        "This password reset link is invalid or has expired"
      );
    }

    validatePasswordPolicy(
      dto.newPassword,
      {
        email: user.email,
        name: user.name,
      }
    );

    const matchesCurrent =
      await argon2
        .verify(
          user.passwordHash,
          dto.newPassword
        )
        .catch(() => false);

    if (matchesCurrent) {
      logAudit({
        user: user._id,
        email: user.email,
        action:
          "PASSWORD_REUSE_BLOCKED",
        ip: meta.ip,
        userAgent:
          meta.userAgent,
        detail:
          "Password reset attempted with current password",
      });

      throw ApiError.badRequest(
        "You cannot reuse your current password"
      );
    }

    const previousPasswords =
      await PasswordHistoryModel.find({
        user: user._id,
      })
        .sort({
          createdAt: -1,
        })
        .limit(
          PASSWORD_HISTORY_LIMIT
        )
        .select(
          "+passwordHash"
        );

    for (
      const previousPassword of
      previousPasswords
    ) {
      const reused =
        await argon2
          .verify(
            previousPassword.passwordHash,
            dto.newPassword
          )
          .catch(() => false);

      if (reused) {
        logAudit({
          user: user._id,
          email: user.email,
          action:
            "PASSWORD_REUSE_BLOCKED",
          ip: meta.ip,
          userAgent:
            meta.userAgent,
          detail:
            "Password reset attempted with a recent password",
        });

        throw ApiError.badRequest(
          "You cannot reuse any of your previous five passwords"
        );
      }
    }

    const previousCurrentHash =
      user.passwordHash;

    const newPasswordHash =
      await hashPassword(
        dto.newPassword
      );

    await PasswordHistoryModel.create({
      user: user._id,
      passwordHash:
        previousCurrentHash,
    });

    user.passwordHash =
      newPasswordHash;

    user.passwordChangedAt =
      new Date();

    user.passwordExpiresAt =
      getPasswordExpiryDate();

    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;

    user.sessions = [];

    await user.save();
    await LoginAttemptModel.deleteOne({
      identifierHash:
        hashLoginIdentifier(
          user.email
        ),
    });

    await PasswordResetTokenModel.deleteMany({
      user: user._id,
    });

    const historyRecords =
      await PasswordHistoryModel.find({
        user: user._id,
      })
        .sort({
          createdAt: -1,
        })
        .select("_id")
        .lean();

    const obsoleteIds =
      historyRecords
        .slice(
          PASSWORD_HISTORY_LIMIT
        )
        .map(
          (record) =>
            record._id
        );

    if (
      obsoleteIds.length > 0
    ) {
      await PasswordHistoryModel.deleteMany({
        _id: {
          $in: obsoleteIds,
        },
      });
    }

    logAudit({
      user: user._id,
      email: user.email,
      action:
        "PASSWORD_RESET_SUCCESS",
      ip: meta.ip,
      userAgent:
        meta.userAgent,
      detail:
        "Password reset completed and all sessions revoked",
    });
  }
}

