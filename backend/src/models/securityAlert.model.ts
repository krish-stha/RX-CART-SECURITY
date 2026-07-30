import {
  Schema,
  model,
  type Document,
  type Types,
} from "mongoose";

export type SecurityAlertSeverity =
  | "low"
  | "medium"
  | "high"
  | "critical";

export type SecurityAlertStatus =
  | "unread"
  | "read"
  | "dismissed";

export type SecurityAlertType =
  | "failed_login"
  | "account_locked"
  | "locked_login_attempt"
  | "mfa_failure"
  | "token_reuse"
  | "password_reuse"
  | "password_expired"
  | "ip_access_blocked"
  | "role_changed"
  | "security_configuration";

export interface ISecurityAlert
  extends Document<Types.ObjectId> {
  type: SecurityAlertType;
  severity: SecurityAlertSeverity;
  status: SecurityAlertStatus;
  title: string;
  message: string;
  sourceAction: string;
  user?: Types.ObjectId;
  email?: string;
  ip?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
  fingerprint: string;
  occurrenceCount: number;
  firstOccurredAt: Date;
  lastOccurredAt: Date;
  readAt?: Date;
  dismissedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const securityAlertSchema =
  new Schema<ISecurityAlert>(
    {
      type: {
        type: String,
        required: true,
        index: true,
      },
      severity: {
        type: String,
        enum: [
          "low",
          "medium",
          "high",
          "critical",
        ],
        required: true,
        index: true,
      },
      status: {
        type: String,
        enum: [
          "unread",
          "read",
          "dismissed",
        ],
        default: "unread",
        index: true,
      },
      title: {
        type: String,
        required: true,
        maxlength: 160,
      },
      message: {
        type: String,
        required: true,
        maxlength: 1000,
      },
      sourceAction: {
        type: String,
        required: true,
        index: true,
      },
      user: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
      email: {
        type: String,
        lowercase: true,
        trim: true,
        index: true,
      },
      ip: {
        type: String,
        trim: true,
        index: true,
      },
      userAgent: {
        type: String,
        maxlength: 500,
      },
      metadata: {
        type: Schema.Types.Mixed,
      },
      fingerprint: {
        type: String,
        required: true,
        index: true,
      },
      occurrenceCount: {
        type: Number,
        default: 1,
        min: 1,
      },
      firstOccurredAt: {
        type: Date,
        default: Date.now,
      },
      lastOccurredAt: {
        type: Date,
        default: Date.now,
        index: true,
      },
      readAt: Date,
      dismissedAt: Date,
    },
    {
      timestamps: true,
      versionKey: false,
    }
  );

securityAlertSchema.index({
  status: 1,
  severity: 1,
  lastOccurredAt: -1,
});

securityAlertSchema.index({
  fingerprint: 1,
  status: 1,
  lastOccurredAt: -1,
});

export const SecurityAlertModel =
  model<ISecurityAlert>(
    "SecurityAlert",
    securityAlertSchema
  );