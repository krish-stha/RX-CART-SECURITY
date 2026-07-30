import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import {
  UserModel,
  type UserRole,
  getPasswordExpiryDate,
  hashPassword,
} from "../models/user.model";
import { logAudit } from "../models/audit.model";
import { ApiError } from "../utils/apiError";
import { createCsv, parseCsv } from "../utils/csv";
import { type RequestMeta } from "./auth.service";

const IMPORTABLE_ROLES = new Set<UserRole>(["customer", "pharmacist"]);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_IMPORT_ROWS = 500;
const MIN_PASSWORD_LENGTH = 12;

export interface UserImportResult {
  totalRows: number;
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  errors: Array<{ row: number; email?: string; message: string }>;
}

export class AdminService {
  async listUsers(page: number, limit: number) {
    const total = await UserModel.countDocuments();
    const items = await UserModel.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("name email role mfa.enabled failedLoginAttempts lockUntil createdAt");
    return { items, total, page, pages: Math.ceil(total / limit) };
  }

  async exportUsers(actorId: string, meta: RequestMeta) {
    const users = await UserModel.find()
      .sort({ createdAt: 1 })
      .select("name email role mfa.enabled failedLoginAttempts lockUntil createdAt updatedAt")
      .lean();

    const csv = createCsv(
      [
        "name",
        "email",
        "role",
        "mfaEnabled",
        "failedLoginAttempts",
        "lockedUntil",
        "createdAt",
        "updatedAt",
      ],
      users.map((user) => ({
        name: user.name,
        email: user.email,
        role: user.role,
        mfaEnabled: Boolean(user.mfa?.enabled),
        failedLoginAttempts: user.failedLoginAttempts ?? 0,
        lockedUntil: user.lockUntil?.toISOString() ?? "",
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      }))
    );

    logAudit({
      user: new Types.ObjectId(actorId),
      action: "USERS_EXPORTED",
      ip: meta.ip,
      userAgent: meta.userAgent,
      detail: `Exported ${users.length} user records`,
    });

    return { csv, count: users.length };
  }

  async importUsers(
    actorId: string,
    csvBuffer: Buffer,
    updateExisting: boolean,
    meta: RequestMeta
  ): Promise<UserImportResult> {
    let rows;

    try {
      rows = parseCsv(csvBuffer.toString("utf8"));
    } catch (error) {
      throw ApiError.badRequest(
        error instanceof Error ? error.message : "CSV could not be parsed"
      );
    }

    if (rows.length === 0) {
      throw ApiError.badRequest("CSV does not contain any user rows");
    }

    if (rows.length > MAX_IMPORT_ROWS) {
      throw ApiError.badRequest(
        `CSV contains too many rows. Maximum allowed is ${MAX_IMPORT_ROWS}`
      );
    }

    const result: UserImportResult = {
      totalRows: rows.length,
      created: 0,
      updated: 0,
      skipped: 0,
      failed: 0,
      errors: [],
    };

    const seenEmails = new Set<string>();

    for (let index = 0; index < rows.length; index += 1) {
      const rowNumber = index + 2;
      const row = rows[index];

      const name = row.name?.trim() ?? "";
      const email = row.email?.trim().toLowerCase() ?? "";
      const role = (row.role?.trim().toLowerCase() || "customer") as UserRole;
      const password = row.password ?? "";

      try {
        if (!name || name.length > 100) {
          throw new Error("Name is required and must not exceed 100 characters");
        }

        if (!EMAIL_PATTERN.test(email) || email.length > 254) {
          throw new Error("Email address is invalid");
        }

        if (seenEmails.has(email)) {
          throw new Error("Duplicate email appears in the CSV");
        }
        seenEmails.add(email);

        if (!IMPORTABLE_ROLES.has(role)) {
          throw new Error("Role must be customer or pharmacist");
        }

        const existing = await UserModel.findOne({ email }).select(
          "+passwordHash role"
        );

        if (existing) {
          if (existing.role === "admin") {
            throw new Error("Admin accounts cannot be modified by import");
          }

          if (!updateExisting) {
            result.skipped += 1;
            continue;
          }

          existing.name = name;
          existing.role = role;

          if (password) {
            if (password.length < MIN_PASSWORD_LENGTH) {
              throw new Error(
                `Password must contain at least ${MIN_PASSWORD_LENGTH} characters`
              );
            }
            existing.passwordHash = await hashPassword(password);
            existing.passwordChangedAt = new Date();
            existing.passwordExpiresAt = getPasswordExpiryDate();
            existing.sessions = [];
          }

          await existing.save();
          result.updated += 1;
          continue;
        }

        if (password.length < MIN_PASSWORD_LENGTH) {
          throw new Error(
            `A password of at least ${MIN_PASSWORD_LENGTH} characters is required for a new user`
          );
        }

        await UserModel.create({
          name,
          email,
          role,
          passwordHash: await hashPassword(password),
          passwordChangedAt: new Date(),
          passwordExpiresAt: getPasswordExpiryDate(),
          mfa: {
            enabled: false,
            backupCodes: [],
          },
          failedLoginAttempts: 0,
          sessions: [],
        });

        result.created += 1;
      } catch (error) {
        result.failed += 1;
        result.errors.push({
          row: rowNumber,
          email: email || undefined,
          message: error instanceof Error ? error.message : "Import failed",
        });
      }
    }

    logAudit({
      user: new Types.ObjectId(actorId),
      action: "USERS_IMPORTED",
      ip: meta.ip,
      userAgent: meta.userAgent,
      detail: [
        `rows=${result.totalRows}`,
        `created=${result.created}`,
        `updated=${result.updated}`,
        `skipped=${result.skipped}`,
        `failed=${result.failed}`,
        `updateExisting=${updateExisting}`,
      ].join(" "),
    });

    return result;
  }

  async changeRole(
    actorId: string,
    targetId: string,
    role: UserRole,
    meta: RequestMeta
  ) {
    if (!Types.ObjectId.isValid(targetId)) throw ApiError.notFound("User not found");
    if (actorId === targetId)
      throw ApiError.forbidden("You cannot change your own role");

    const target = await UserModel.findById(targetId);
    if (!target) throw ApiError.notFound("User not found");
    if (target.role === "admin")
      throw ApiError.forbidden("Admin accounts cannot be modified via the API");

    const oldRole = target.role;
    target.role = role;
    await target.save();

    logAudit({
      user: target._id,
      email: target.email,
      action: "ROLE_CHANGED",
      ip: meta.ip,
      userAgent: meta.userAgent,
      detail: `${oldRole} -> ${role} by admin ${actorId}`,
    });

    return { id: target._id.toString(), email: target.email, role: target.role };
  }
}

export const createImportTemplate = (): string =>
  createCsv(
    ["name", "email", "role", "password"],
    [
      {
        name: "Example Customer",
        email: "customer@example.com",
        role: "customer",
        password: randomBytes(9).toString("base64url"),
      },
    ]
  );