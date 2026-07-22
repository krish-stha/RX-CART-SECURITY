import { Response } from "express";
import { PaymentService } from "../services/payment.service";
import { OrderModel } from "../models/order.model";
import { UserModel } from "../models/user.model";
import { asyncHandler } from "../utils/asyncHandler";
import { ok } from "../utils/apiResponse";
import { ApiError } from "../utils/apiError";
import { AuthRequest } from "../middlewares/auth.middleware";
import { Types } from "mongoose";

const service = new PaymentService();

const loadOwnedUnpaidOrder = async (orderId: string, userId: string) => {
  if (!Types.ObjectId.isValid(orderId)) throw ApiError.notFound("Order not found");
  const order = await OrderModel.findOne({ _id: orderId, user: userId });
  if (!order) throw ApiError.notFound("Order not found");
  if (order.paymentStatus === "PAID")
    throw ApiError.conflict("This order is already paid");
  return order;
};

export class PaymentController {
  esewaInit = asyncHandler(async (req: AuthRequest, res: Response) => {
    const order = await loadOwnedUnpaidOrder(req.params.orderId, req.user!.id);
    const form = service.buildEsewaForm(order._id.toString(), order.totalAmount);
    return ok(res, form);
  });

  esewaVerify = asyncHandler(async (req: AuthRequest, res: Response) => {
    const order = await service.verifyEsewa(String(req.body.data ?? ""));
    return ok(res, { orderId: order._id.toString() }, "Payment confirmed");
  });

  khaltiInit = asyncHandler(async (req: AuthRequest, res: Response) => {
    const order = await loadOwnedUnpaidOrder(req.params.orderId, req.user!.id);
    const user = await UserModel.findById(req.user!.id).select("name email");
    const result = await service.initiateKhalti(
      order._id.toString(),
      order.totalAmount,
      { name: user?.name ?? "Customer", email: user?.email ?? "customer@rxcart.com" }
    );
    return ok(res, result);
  });

  khaltiVerify = asyncHandler(async (req: AuthRequest, res: Response) => {
    const pidx = String(req.body.pidx ?? "");
    const purchaseOrderId = String(req.body.purchase_order_id ?? "");
    if (!pidx || !purchaseOrderId)
      throw ApiError.badRequest("Missing pidx or purchase_order_id");
    const order = await service.verifyKhalti(pidx, purchaseOrderId);
    return ok(res, { orderId: order._id.toString() }, "Payment confirmed");
  });
}