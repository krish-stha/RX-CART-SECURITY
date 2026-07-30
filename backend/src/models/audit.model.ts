import { createSecurityAlertFromAudit } from "../services/securityAlert.service";

import {
  Schema,
  model,
  type Document,
  type Types,
} from "mongoose";

export type AuditAction =
  | "REGISTER"
  | "LOGIN_SUCCESS"
  | "LOGIN_FAIL"
  | "ACCOUNT_LOCKED"
  | "LOCKED_LOGIN_ATTEMPT"
  | "TOKEN_REFRESH"
  | "TOKEN_REUSE_DETECTED"
  | "LOGOUT"
  | "MFA_ENABLED"
  | "MFA_DISABLED"
  | "MFA_FAIL"
  | "MFA_SUCCESS"
  | "MFA_BACKUP_CODE_USED"
  | "PASSWORD_CHANGE_SUCCESS"
  | "PASSWORD_CHANGE_FAIL"
  | "PASSWORD_REUSE_BLOCKED"
  | "PASSWORD_EXPIRED"
  | "PASSWORD_RESET_REQUESTED"
  | "PASSWORD_RESET_SUCCESS"
  | "ROLE_CHANGED"
  | "USERS_EXPORTED"
  | "USERS_IMPORTED"
  | "IP_ACCESS_BLOCKED"
  | "IP_RULE_CREATED"
  | "IP_RULE_UPDATED"
  | "IP_RULE_DELETED"
  | "PRESCRIPTION_UPLOADED"
  | "PRESCRIPTION_APPROVED"
  | "PRESCRIPTION_REJECTED"
  | "DOCUMENT_VIEWED"
  | "REFUND_REQUESTED"
  | "REFUND_APPROVED"
  | "REFUND_REJECTED"
  | "REFUND_COMPLETED";

export interface IAuditLog
  extends Document<Types.ObjectId> {
  user?: Types.ObjectId;
  email?: string;
  action: AuditAction;
  ip?: string;
  userAgent?: string;
  detail?: string;
  createdAt: Date;
}

const auditSchema =
  new Schema<IAuditLog>(
    {
      user: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },

      email: {
        type: String,
        lowercase: true,
        trim: true,
      },

      action: {
        type: String,
        required: true,
      },

      ip: {
        type: String,
      },

      userAgent: {
        type: String,
      },

      detail: {
        type: String,
        maxlength: 500,
      },

      createdAt: {
        type: Date,
        default: Date.now,
        expires: "90d",
      },
    },
    {
      versionKey: false,
    }
  );

auditSchema.index({
  email: 1,
  createdAt: -1,
});

export const AuditModel =
  model<IAuditLog>(
    "AuditLog",
    auditSchema
  );

export const logAudit = (
  entry: {
    user?: Types.ObjectId;
    email?: string;
    action: AuditAction;
    ip?: string;
    userAgent?: string;
    detail?: string;
  }
): void => {
  AuditModel.create(entry)
    .then(() =>
      createSecurityAlertFromAudit(entry)
    )
    .catch(
      (error) => {
        console.error(
          "Audit/security alert write failed:",
          error
        );
      }
    );
};
