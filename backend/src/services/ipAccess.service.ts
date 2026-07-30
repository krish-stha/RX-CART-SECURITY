import { Types } from "mongoose";
import {
  IpAccessRuleModel,
  type IpRuleAction,
} from "../models/ipAccessRule.model";
import { logAudit } from "../models/audit.model";
import { ApiError } from "../utils/apiError";
import { networkContainsIp, parseNetwork } from "../utils/ip";
import type {
  CreateIpAccessRuleDTO,
  UpdateIpAccessRuleDTO,
} from "../dtos/ipAccess.dto";
import type { RequestMeta } from "./auth.service";

interface ListQuery {
  page: number;
  limit: number;
  search?: string;
  action?: IpRuleAction;
  status?: "active" | "disabled" | "expired";
}

const expiryValue = (
  value: string | null | undefined
): Date | undefined => {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw ApiError.badRequest("Expiration date is invalid");
  }
  return date;
};

const isEffective = (
  enabled: boolean,
  expiresAt?: Date
): boolean =>
  enabled && (!expiresAt || expiresAt.getTime() > Date.now());

const assertNoSelfBlock = (
  network: string,
  action: IpRuleAction,
  enabled: boolean,
  expiresAt: Date | undefined,
  requestIp: string | undefined,
  confirmed: boolean
): void => {
  if (
    action === "block" &&
    isEffective(enabled, expiresAt) &&
    requestIp &&
    networkContainsIp(network, requestIp) &&
    !confirmed
  ) {
    throw ApiError.badRequest(
      "This rule matches your current IP. Set confirmSelfBlock=true to continue."
    );
  }
};

const serialize = (rule: any) => ({
  id: rule._id.toString(),
  network: rule.network,
  family: rule.family,
  prefix: rule.prefix,
  action: rule.action,
  priority: rule.priority,
  enabled: rule.enabled,
  expiresAt: rule.expiresAt?.toISOString(),
  note: rule.note ?? "",
  active:
    rule.enabled &&
    (!rule.expiresAt || rule.expiresAt.getTime() > Date.now()),
  createdAt: rule.createdAt.toISOString(),
  updatedAt: rule.updatedAt.toISOString(),
});

export class IpAccessService {
  async list(query: ListQuery) {
    const now = new Date();
    const filter: Record<string, unknown> = {};

    if (query.search) {
      filter.$or = [
        { network: { $regex: query.search, $options: "i" } },
        { note: { $regex: query.search, $options: "i" } },
      ];
    }
    if (query.action) filter.action = query.action;
    if (query.status === "disabled") filter.enabled = false;
    if (query.status === "expired") {
      filter.enabled = true;
      filter.expiresAt = { $lte: now };
    }
    if (query.status === "active") {
      filter.enabled = true;
      filter.$and = [
        {
          $or: [
            { expiresAt: { $exists: false } },
            { expiresAt: null },
            { expiresAt: { $gt: now } },
          ],
        },
      ];
    }

    const [items, total, active, blocked, allowed] = await Promise.all([
      IpAccessRuleModel.find(filter)
        .sort({ priority: -1, createdAt: -1 })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit),
      IpAccessRuleModel.countDocuments(filter),
      IpAccessRuleModel.countDocuments({
        enabled: true,
        $or: [
          { expiresAt: { $exists: false } },
          { expiresAt: null },
          { expiresAt: { $gt: now } },
        ],
      }),
      IpAccessRuleModel.countDocuments({ action: "block" }),
      IpAccessRuleModel.countDocuments({ action: "allow" }),
    ]);

    return {
      items: items.map(serialize),
      total,
      page: query.page,
      pages: Math.ceil(total / query.limit),
      summary: { active, blocked, allowed },
    };
  }

  async create(
    actorId: string,
    dto: CreateIpAccessRuleDTO,
    meta: RequestMeta
  ) {
    const parsed = parseNetwork(dto.network);
    const expiresAt = expiryValue(dto.expiresAt);
    assertNoSelfBlock(
      parsed.normalized,
      dto.action,
      dto.enabled,
      expiresAt,
      meta.ip,
      dto.confirmSelfBlock
    );

    try {
      const rule = await IpAccessRuleModel.create({
        network: parsed.normalized,
        family: parsed.family,
        prefix: parsed.prefix,
        action: dto.action,
        priority: dto.priority,
        enabled: dto.enabled,
        expiresAt,
        note: dto.note || undefined,
        createdBy: new Types.ObjectId(actorId),
        updatedBy: new Types.ObjectId(actorId),
      });

      logAudit({
        user: new Types.ObjectId(actorId),
        action: "IP_RULE_CREATED",
        ip: meta.ip,
        userAgent: meta.userAgent,
        detail: `${rule.action} ${rule.network} priority=${rule.priority}`,
      });
      return serialize(rule);
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        (error as { code?: number }).code === 11000
      ) {
        throw new ApiError(409, "An identical IP access rule already exists");
      }
      throw error;
    }
  }

  async update(
    actorId: string,
    id: string,
    dto: UpdateIpAccessRuleDTO,
    meta: RequestMeta
  ) {
    if (!Types.ObjectId.isValid(id)) throw ApiError.notFound("IP rule not found");
    const rule = await IpAccessRuleModel.findById(id);
    if (!rule) throw ApiError.notFound("IP rule not found");

    let network = rule.network;
    let family = rule.family;
    let prefix = rule.prefix;
    if (dto.network !== undefined) {
      const parsed = parseNetwork(dto.network);
      network = parsed.normalized;
      family = parsed.family;
      prefix = parsed.prefix;
    }

    const action = dto.action ?? rule.action;
    const enabled = dto.enabled ?? rule.enabled;
    const expiresAt =
      dto.expiresAt !== undefined
        ? expiryValue(dto.expiresAt)
        : rule.expiresAt;

    assertNoSelfBlock(
      network,
      action,
      enabled,
      expiresAt,
      meta.ip,
      dto.confirmSelfBlock ?? false
    );

    rule.network = network;
    rule.family = family;
    rule.prefix = prefix;
    rule.action = action;
    if (dto.priority !== undefined) rule.priority = dto.priority;
    rule.enabled = enabled;
    rule.expiresAt = expiresAt;
    if (dto.note !== undefined) rule.note = dto.note || undefined;
    rule.updatedBy = new Types.ObjectId(actorId);

    try {
      await rule.save();
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        (error as { code?: number }).code === 11000
      ) {
        throw new ApiError(409, "An identical IP access rule already exists");
      }
      throw error;
    }

    logAudit({
      user: new Types.ObjectId(actorId),
      action: "IP_RULE_UPDATED",
      ip: meta.ip,
      userAgent: meta.userAgent,
      detail: `${rule.action} ${rule.network} priority=${rule.priority} enabled=${rule.enabled}`,
    });
    return serialize(rule);
  }

  async remove(
    actorId: string,
    id: string,
    meta: RequestMeta
  ) {
    if (!Types.ObjectId.isValid(id)) throw ApiError.notFound("IP rule not found");
    const rule = await IpAccessRuleModel.findByIdAndDelete(id);
    if (!rule) throw ApiError.notFound("IP rule not found");

    logAudit({
      user: new Types.ObjectId(actorId),
      action: "IP_RULE_DELETED",
      ip: meta.ip,
      userAgent: meta.userAgent,
      detail: `${rule.action} ${rule.network}`,
    });
    return { id };
  }

  async evaluate(ip: string) {
    const now = new Date();
    const rules = await IpAccessRuleModel.find({
      enabled: true,
      $or: [
        { expiresAt: { $exists: false } },
        { expiresAt: null },
        { expiresAt: { $gt: now } },
      ],
    })
      .sort({ priority: -1, action: 1, createdAt: 1 })
      .lean();

    const matches = rules.filter((rule) =>
      networkContainsIp(rule.network, ip)
    );
    if (matches.length === 0) return { decision: "neutral" as const };

    const highestPriority = matches[0].priority;
    const top = matches.filter(
      (rule) => rule.priority === highestPriority
    );
    const winner =
      top.find((rule) => rule.action === "allow") ?? top[0];

    return {
      decision: winner.action,
      ruleId: winner._id.toString(),
      network: winner.network,
      priority: winner.priority,
    };
  }
}