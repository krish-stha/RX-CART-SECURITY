import { Router } from "express";
import { AuditModel } from "../models/audit.model";
import { protect, requireRole } from "../middlewares/auth.middleware";
import { asyncHandler } from "../utils/asyncHandler";
import { ok } from "../utils/apiResponse";

const router = Router();

router.get(
  "/",
  protect,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 25));
    const action = req.query.action as string | undefined;

    const filter: Record<string, unknown> = {};
    if (action) filter.action = action;

    const total = await AuditModel.countDocuments(filter);
    const items = await AuditModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("user", "name email role");
    return ok(res, { items, total, page, pages: Math.ceil(total / limit) });
  })
);

export default router;