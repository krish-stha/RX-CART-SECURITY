import crypto from "crypto";
import type { Types } from "mongoose";

import {
  SecurityAlertModel,
  type ISecurityAlert,
  type SecurityAlertSeverity,
  type SecurityAlertType,
} from "../models/securityAlert.model";
import type { AuditAction } from "../models/audit.model";
import type { ListSecurityAlertsQuery } from "../dtos/securityAlert.dto";
import { ApiError } from "../utils/apiError";

interface AuditAlertEntry {
  user?: Types.ObjectId;
  email?: string;
  action: AuditAction;
  ip?: string;
  userAgent?: string;
  detail?: string;
}

interface AlertRule {
  type: SecurityAlertType;
  severity: SecurityAlertSeverity;
  title: string;
  message: (entry: AuditAlertEntry) => string;
}

const RULES: Partial<
  Record<AuditAction, AlertRule>
> = {
  LOGIN_FAIL: {
    type: "failed_login",
    severity: "medium",
    title: "Failed login detected",
    message: (entry) =>
      `A failed login was recorded${entry.email ? ` for ${entry.email}` : ""}.`,
  },
  ACCOUNT_LOCKED: {
    type: "account_locked",
    severity: "high",
    title: "Account locked",
    message: (entry) =>
      `An account was locked after repeated authentication failures${entry.email ? `: ${entry.email}` : "."}`,
  },
  LOCKED_LOGIN_ATTEMPT: {
    type: "locked_login_attempt",
    severity: "high",
    title: "Login attempted on locked account",
    message: (entry) =>
      `A login was attempted while the account was locked${entry.email ? `: ${entry.email}` : "."}`,
  },
  MFA_FAIL: {
    type: "mfa_failure",
    severity: "high",
    title: "MFA verification failed",
    message: (entry) =>
      `A multi-factor authentication attempt failed${entry.email ? ` for ${entry.email}` : "."}`,
  },
  TOKEN_REUSE_DETECTED: {
    type: "token_reuse",
    severity: "critical",
    title: "Refresh token reuse detected",
    message: () =>
      "A previously rotated refresh token was reused. Active sessions may be compromised.",
  },
  PASSWORD_REUSE_BLOCKED: {
    type: "password_reuse",
    severity: "medium",
    title: "Password reuse blocked",
    message: (entry) =>
      `A password-history policy blocked a reused password${entry.email ? ` for ${entry.email}` : "."}`,
  },
  PASSWORD_EXPIRED: {
    type: "password_expired",
    severity: "low",
    title: "Expired password used",
    message: (entry) =>
      `A user attempted to continue with an expired password${entry.email ? `: ${entry.email}` : "."}`,
  },
  IP_ACCESS_BLOCKED: {
    type: "ip_access_blocked",
    severity: "high",
    title: "IP access blocked",
    message: (entry) =>
      `A request was blocked by the IP access policy${entry.ip ? ` from ${entry.ip}` : "."}`,
  },
  ROLE_CHANGED: {
    type: "role_changed",
    severity: "medium",
    title: "User role changed",
    message: (entry) =>
      entry.detail ??
      "An administrator changed a user's role.",
  },
  MFA_DISABLED: {
    type: "security_configuration",
    severity: "high",
    title: "MFA disabled",
    message: (entry) =>
      `Multi-factor authentication was disabled${entry.email ? ` for ${entry.email}` : "."}`,
  },
  IP_RULE_CREATED: {
    type: "security_configuration",
    severity: "medium",
    title: "IP access rule created",
    message: (entry) =>
      entry.detail ??
      "An administrator created an IP access rule.",
  },
  IP_RULE_UPDATED: {
    type: "security_configuration",
    severity: "medium",
    title: "IP access rule updated",
    message: (entry) =>
      entry.detail ??
      "An administrator updated an IP access rule.",
  },
  IP_RULE_DELETED: {
    type: "security_configuration",
    severity: "high",
    title: "IP access rule deleted",
    message: (entry) =>
      entry.detail ??
      "An administrator deleted an IP access rule.",
  },
};

const createFingerprint = (
  rule: AlertRule,
  entry: AuditAlertEntry
): string =>
  crypto
    .createHash("sha256")
    .update(
      [
        rule.type,
        entry.action,
        entry.user?.toString() ?? "",
        entry.email?.toLowerCase() ?? "",
        entry.ip ?? "",
      ].join("|")
    )
    .digest("hex");

export const createSecurityAlertFromAudit = async (
  entry: AuditAlertEntry
): Promise<void> => {
  const rule = RULES[entry.action];

  if (!rule) {
    return;
  }

  const now = new Date();
  const fingerprint =
    createFingerprint(rule, entry);
  const dedupeSince = new Date(
    now.getTime() - 15 * 60 * 1000
  );

  const existing =
    await SecurityAlertModel.findOne({
      fingerprint,
      status: {
        $ne: "dismissed",
      },
      lastOccurredAt: {
        $gte: dedupeSince,
      },
    });

  if (existing) {
    existing.occurrenceCount += 1;
    existing.lastOccurredAt = now;
    existing.status = "unread";
    existing.readAt = undefined;
    existing.message = rule.message(entry);
    existing.metadata = {
      detail: entry.detail,
    };
    await existing.save();
    return;
  }

  await SecurityAlertModel.create({
    type: rule.type,
    severity: rule.severity,
    status: "unread",
    title: rule.title,
    message: rule.message(entry),
    sourceAction: entry.action,
    user: entry.user,
    email: entry.email,
    ip: entry.ip,
    userAgent: entry.userAgent,
    metadata: {
      detail: entry.detail,
    },
    fingerprint,
    occurrenceCount: 1,
    firstOccurredAt: now,
    lastOccurredAt: now,
  });
};

export class SecurityAlertService {
  async list(
    query: ListSecurityAlertsQuery
  ) {
    const {
      page,
      limit,
      severity,
      status,
      type,
      search,
    } = query;

    const filter: Record<string, unknown> =
      {};

    if (severity) {
      filter.severity = severity;
    }

    if (status) {
      filter.status = status;
    } else {
      filter.status = {
        $ne: "dismissed",
      };
    }

    if (type) {
      filter.type = type;
    }

    if (search) {
      const safe = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );
      const regex = new RegExp(safe, "i");
      filter.$or = [
        { title: regex },
        { message: regex },
        { email: regex },
        { ip: regex },
        { sourceAction: regex },
      ];
    }

    const skip = (page - 1) * limit;

    const [
      items,
      total,
      unread,
      critical,
      high,
    ] = await Promise.all([
      SecurityAlertModel.find(filter)
        .populate("user", "name email")
        .sort({
          lastOccurredAt: -1,
          createdAt: -1,
        })
        .skip(skip)
        .limit(limit)
        .lean(),
      SecurityAlertModel.countDocuments(
        filter
      ),
      SecurityAlertModel.countDocuments({
        status: "unread",
      }),
      SecurityAlertModel.countDocuments({
        status: {
          $ne: "dismissed",
        },
        severity: "critical",
      }),
      SecurityAlertModel.countDocuments({
        status: {
          $ne: "dismissed",
        },
        severity: "high",
      }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      pages: Math.max(
        1,
        Math.ceil(total / limit)
      ),
      summary: {
        unread,
        critical,
        high,
      },
    };
  }

  async markRead(id: string) {
    const alert =
      await SecurityAlertModel.findByIdAndUpdate(
        id,
        {
          $set: {
            status: "read",
            readAt: new Date(),
          },
          $unset: {
            dismissedAt: 1,
          },
        },
        {
          new: true,
          runValidators: true,
        }
      );

    if (!alert) {
      throw ApiError.notFound(
        "Security alert not found"
      );
    }

    return alert;
  }

  async dismiss(id: string) {
    const alert =
      await SecurityAlertModel.findByIdAndUpdate(
        id,
        {
          $set: {
            status: "dismissed",
            dismissedAt: new Date(),
          },
        },
        {
          new: true,
          runValidators: true,
        }
      );

    if (!alert) {
      throw ApiError.notFound(
        "Security alert not found"
      );
    }

    return alert;
  }
}