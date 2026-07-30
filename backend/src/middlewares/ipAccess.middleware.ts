import type { Request, Response, NextFunction } from "express";
import { isProd } from "../config/env";
import { logAudit } from "../models/audit.model";
import { IpAccessService } from "../services/ipAccess.service";
import { normalizeIp } from "../utils/ip";
import { ApiError } from "../utils/apiError";

const service = new IpAccessService();

const DEVELOPMENT_LOOPBACKS = new Set([
  "127.0.0.1",
  "::1",
]);

export const ipAccessControl = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (req.path === "/api/health") {
      next();
      return;
    }

    const ip = normalizeIp(req.ip || req.socket.remoteAddress || "");
    if (!isProd && DEVELOPMENT_LOOPBACKS.has(ip)) {
      next();
      return;
    }

    const result = await service.evaluate(ip);
    if (result.decision !== "block") {
      next();
      return;
    }

    logAudit({
      action: "IP_ACCESS_BLOCKED",
      ip,
      userAgent: req.headers["user-agent"],
      detail: `rule=${result.ruleId} network=${result.network} priority=${result.priority}`,
    });

    next(new ApiError(403, "Access denied by network policy"));
  } catch (error) {
    if (error instanceof ApiError) {
      next(error);
      return;
    }

    /*
     * Fail open on database/runtime errors so an operational problem does not
     * lock every user out. The error is still recorded server-side.
     */
    console.error("IP access middleware failed:", error);
    next();
  }
};