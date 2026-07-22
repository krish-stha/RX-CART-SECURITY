import { Response } from "express";
import { RefundService } from "../services/refund.service";
import { asyncHandler } from "../utils/asyncHandler";
import { ok } from "../utils/apiResponse";
import { AuthRequest } from "../middlewares/auth.middleware";

const service = new RefundService();

export class RefundController {
  request = asyncHandler(async (req: AuthRequest, res: Response) => {
    const order = await service.requestRefund(
      req.params.orderId,
      req.user!.id,
      req.body
    );
    return ok(res, { order }, "Refund request submitted.");
  });

  process = asyncHandler(async (req: AuthRequest, res: Response) => {
    const order = await service.processRefund(
      req.params.orderId,
      req.user!.id,
      req.body
    );
    return ok(res, { order }, "Refund updated");
  });

  list = asyncHandler(async (req: AuthRequest, res: Response) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const status = req.query.status as string | undefined;
    const result = await service.listRefundRequests(page, limit, status);
    return ok(res, result);
  });
}