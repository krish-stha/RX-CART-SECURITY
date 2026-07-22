import { Types } from "mongoose";
import { OrderModel } from "../models/order.model";
import { ApiError } from "../utils/apiError";
import { logAudit } from "../models/audit.model";
import { RequestRefundDTO, ProcessRefundDTO } from "../dtos/refund.dto";

export class RefundService {
  async requestRefund(orderId: string, userId: string, dto: RequestRefundDTO) {
    if (!Types.ObjectId.isValid(orderId))
      throw ApiError.notFound("Order not found");

    const order = await OrderModel.findOne({ _id: orderId, user: userId });
    if (!order) throw ApiError.notFound("Order not found");

    // Refund is tied to payment, not order status.
    // Only paid orders can be refunded.
    if (order.paymentStatus !== "PAID")
      throw ApiError.badRequest(
        "This order has not been paid, so there is nothing to refund."
      );

    if (order.refundStatus !== "NONE")
      throw ApiError.conflict(
        `A refund request already exists (status: ${order.refundStatus}).`
      );

    // 7-day refund window from when payment was confirmed.
    // Find the timestamp payment happened: for online = PAID event,
    // for COD = DELIVERED event.
    const paidEvent = [...order.statusHistory]
      .reverse()
      .find((e) => e.status === "PAID" || e.status === "DELIVERED");
    const paidAt = paidEvent?.timestamp ?? order.updatedAt;
    const daysSincePaid =
      (Date.now() - new Date(paidAt).getTime()) / (1000 * 60 * 60 * 24);

    if (daysSincePaid > 7)
      throw ApiError.badRequest(
        "The 7-day refund window for this order has closed."
      );

    order.refundStatus = "REQUESTED";
    order.refundReason = dto.reason;
    order.refundRequestedAt = new Date();
    await order.save();

    logAudit({
      user: new Types.ObjectId(userId),
      action: "REFUND_REQUESTED",
      detail: `Order ${orderId} — ${dto.reason.slice(0, 100)}`,
    });

    return order;
  }

  async processRefund(
    orderId: string,
    adminId: string,
    dto: ProcessRefundDTO
  ) {
    if (!Types.ObjectId.isValid(orderId))
      throw ApiError.notFound("Order not found");

    const order = await OrderModel.findById(orderId);
    if (!order) throw ApiError.notFound("Order not found");

    if (dto.action === "approve") {
      if (order.refundStatus !== "REQUESTED")
        throw ApiError.conflict("Can only approve a REQUESTED refund.");
      if (!dto.refundAmount || dto.refundAmount <= 0)
        throw ApiError.badRequest("Refund amount is required when approving.");
      if (dto.refundAmount > order.totalAmount)
        throw ApiError.badRequest(
          `Refund amount cannot exceed order total (Rs ${order.totalAmount}).`
        );
      order.refundStatus = "APPROVED";
      order.refundAmount = dto.refundAmount;
      order.refundNote = dto.note;
      logAudit({
        user: new Types.ObjectId(adminId),
        action: "REFUND_APPROVED",
        detail: `Order ${orderId} — Rs ${dto.refundAmount} approved`,
      });
    } else if (dto.action === "reject") {
      if (!["REQUESTED", "APPROVED"].includes(order.refundStatus))
        throw ApiError.conflict("Cannot reject in current state.");
      if (!dto.note?.trim())
        throw ApiError.badRequest("A note is required when rejecting.");
      order.refundStatus = "REJECTED";
      order.refundNote = dto.note;
      logAudit({
        user: new Types.ObjectId(adminId),
        action: "REFUND_REJECTED",
        detail: `Order ${orderId} — ${dto.note}`,
      });
    } else if (dto.action === "complete") {
      if (order.refundStatus !== "APPROVED")
        throw ApiError.conflict("Can only complete an APPROVED refund.");
      order.refundStatus = "COMPLETED";
      order.paymentStatus = "REFUNDED";
      order.refundedAt = new Date();
      if (dto.note) order.refundNote = dto.note;
      logAudit({
        user: new Types.ObjectId(adminId),
        action: "REFUND_COMPLETED",
        detail: `Order ${orderId} — Rs ${order.refundAmount} refunded`,
      });
    }

    await order.save();
    return order;
  }

  async listRefundRequests(page: number, limit: number, status?: string) {
    const filter: Record<string, unknown> = {
      refundStatus: { $ne: "NONE" },
    };
    if (status) filter.refundStatus = status;
    const total = await OrderModel.countDocuments(filter);
    const items = await OrderModel.find(filter)
      .sort({ refundRequestedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("user", "name email");
    return { items, total, page, pages: Math.ceil(total / limit) };
  }
}