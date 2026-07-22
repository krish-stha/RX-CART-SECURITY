import { Types } from "mongoose";
import { UserModel, UserRole } from "../models/user.model";
import { logAudit } from "../models/audit.model";
import { ApiError } from "../utils/apiError";
import { RequestMeta } from "./auth.service";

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

  /** Separation of duties:
   *  - can grant only customer/pharmacist (enforced again by the DTO)
   *  - cannot touch admin accounts
   *  - cannot change own role */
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