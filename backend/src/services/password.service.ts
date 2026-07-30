import argon2 from "argon2";
import { Types } from "mongoose";

import {
  UserModel,
  hashPassword,
  getPasswordExpiryDate,
} from "../models/user.model";

import {
  PasswordHistoryModel,
} from "../models/passwordHistory.model";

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
  type ChangePasswordDTO,
} from "../dtos/password.dto";

export interface PasswordRequestMeta {
  ip?: string;
  userAgent?: string;
}

const PASSWORD_HISTORY_LIMIT = 5;

export class PasswordService {
  async changePassword(
    userId: string,
    dto: ChangePasswordDTO,
    meta: PasswordRequestMeta
  ): Promise<void> {
    if (
      !Types.ObjectId.isValid(
        userId
      )
    ) {
      throw ApiError.unauthorized();
    }

    const user =
      await UserModel.findById(
        userId
      ).select(
        "+passwordHash +sessions"
      );

    if (!user) {
      throw ApiError.unauthorized();
    }

    const currentPasswordValid =
      await user
        .verifyPassword(
          dto.currentPassword
        )
        .catch(() => false);

    if (!currentPasswordValid) {
      logAudit({
        user: user._id,
        email: user.email,
        action:
          "PASSWORD_CHANGE_FAIL",
        ip: meta.ip,
        userAgent:
          meta.userAgent,
        detail:
          "Current password verification failed",
      });

      throw ApiError.unauthorized(
        "Current password is incorrect"
      );
    }

    validatePasswordPolicy(
      dto.newPassword,
      {
        email: user.email,
        name: user.name,
      }
    );

    const matchesCurrentPassword =
      await argon2
        .verify(
          user.passwordHash,
          dto.newPassword
        )
        .catch(() => false);

    if (matchesCurrentPassword) {
      logAudit({
        user: user._id,
        email: user.email,
        action:
          "PASSWORD_REUSE_BLOCKED",
        ip: meta.ip,
        userAgent:
          meta.userAgent,
        detail:
          "Attempted to reuse current password",
      });

      throw ApiError.badRequest(
        "You cannot reuse your current password"
      );
    }

    const previousPasswords =
      await PasswordHistoryModel.find(
        {
          user: user._id,
        }
      )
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
            "Attempted to reuse a recent password",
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

    /*
     * Save the old active password before replacing it.
     */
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

    /*
     * Revoke every refresh-token session.
     *
     * The current access token is cleared by the controller.
     */
    user.sessions = [];

    await user.save();

    /*
     * Retain only the five most recent previous hashes.
     */
    const historyRecords =
      await PasswordHistoryModel.find(
        {
          user: user._id,
        }
      )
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
      await PasswordHistoryModel.deleteMany(
        {
          _id: {
            $in: obsoleteIds,
          },
        }
      );
    }

    logAudit({
      user: user._id,
      email: user.email,
      action:
        "PASSWORD_CHANGE_SUCCESS",
      ip: meta.ip,
      userAgent:
        meta.userAgent,
      detail:
        "Password changed and all sessions revoked",
    });
  }
}