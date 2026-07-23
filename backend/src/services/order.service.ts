import { Types } from "mongoose";
import { OrderModel, IOrder } from "../models/order.model";
import { CartModel } from "../models/cart.model";
import { MedicineModel } from "../models/medicine.model";
import { PrescriptionModel } from "../models/prescription.model";
import { PrescriptionService } from "./prescription.service";
import { ApiError } from "../utils/apiError";
import { CheckoutDTO, AdvanceOrderDTO } from "../dtos/order.dto";
import crypto from "crypto";
import { logAudit } from "../models/audit.model";

const prescriptionService = new PrescriptionService();

const generateTrackingNumber = (): string => {
  const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `RXC-${suffix}`;
};

const COD_TRANSITIONS: Record<string, string[]> = {
  PLACED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

const ONLINE_TRANSITIONS: Record<string, string[]> = {
  PLACED: ["PAID", "CANCELLED"],
  PAID: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

const getTransitions = (order: IOrder) =>
  order.paymentMethod === "cod" ? COD_TRANSITIONS : ONLINE_TRANSITIONS;

const orderedLast30Days = async (
  userId: string,
  medicineId: Types.ObjectId
): Promise<number> => {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const result = await OrderModel.aggregate([
    {
      $match: {
        user: new Types.ObjectId(userId),
        status: { $nin: ["CANCELLED"] },
        createdAt: { $gte: since },
      },
    },
    { $unwind: "$items" },
    { $match: { "items.medicine": medicineId } },
    { $group: { _id: null, total: { $sum: "$items.quantity" } } },
  ]);
  return result[0]?.total ?? 0;
};

export class OrderService {
  async checkout(userId: string, dto: CheckoutDTO) {
    const cart = await CartModel.findOne({ user: userId }).populate<{
      items: {
        medicine: {
          _id: Types.ObjectId;
          name: string;
          price: number;
          stock: number;
          requiresPrescription: boolean;
          maxQtyPerOrder: number;
          maxQtyPer30Days?: number;
          isActive: boolean;
        };
        quantity: number;
      }[];
    }>(
      "items.medicine",
      "name price stock requiresPrescription maxQtyPerOrder maxQtyPer30Days isActive"
    );

    const allValid = (cart?.items ?? []).filter((i) => i.medicine);
    const validItems =
      dto.selectedMedicineIds && dto.selectedMedicineIds.length > 0
        ? allValid.filter((i) =>
            dto.selectedMedicineIds!.includes(i.medicine._id.toString())
          )
        : allValid;

    if (validItems.length === 0) throw ApiError.badRequest("Your cart is empty");

    const rxItems = validItems.filter((i) => i.medicine.requiresPrescription);
    let prescriptionDoc = null;

    if (rxItems.length > 0) {
      if (!dto.prescriptionId)
        throw ApiError.badRequest(
          "Your cart contains prescription medicines. Please provide a prescription."
        );
      prescriptionDoc = await prescriptionService.validateForMedicines(
        dto.prescriptionId,
        userId,
        rxItems.map((i) => i.medicine._id)
      );
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const item of validItems) {
      const med = item.medicine;
      if (!med.isActive)
        throw ApiError.badRequest(`${med.name} is no longer available`);
      if (item.quantity > med.maxQtyPerOrder)
        throw ApiError.badRequest(
          `Maximum ${med.maxQtyPerOrder} units per order for ${med.name}`
        );
      if (med.maxQtyPer30Days) {
        const already = await orderedLast30Days(userId, med._id);
        if (already + item.quantity > med.maxQtyPer30Days) {
          const remaining = med.maxQtyPer30Days - already;
          throw ApiError.badRequest(
            `You can only order ${remaining} more unit(s) of ${med.name} in the next 30 days`
          );
        }
      }
      if (med.stock < item.quantity)
        throw ApiError.badRequest(`Insufficient stock for ${med.name}`);

      orderItems.push({
        medicine: med._id,
        name: med.name,
        quantity: item.quantity,
        unitPrice: med.price,
      });
      totalAmount += med.price * item.quantity;
    }

    for (const item of validItems) {
      await MedicineModel.findByIdAndUpdate(item.medicine._id, {
        $inc: { stock: -item.quantity },
      });
    }

    const trackingNumber = generateTrackingNumber();
    const initialStatus = "PLACED";

    const order = await OrderModel.create({
      user: new Types.ObjectId(userId),
      items: orderItems,
      totalAmount,
      status: initialStatus,
      statusHistory: [
        { status: initialStatus, timestamp: new Date(), note: "Order placed" },
      ],
      prescription: prescriptionDoc?._id,
      deliveryAddress: dto.deliveryAddress,
      paymentMethod: dto.paymentMethod ?? "cod",
      trackingNumber,
      contactPhone: dto.contactPhone,
    });

    if (prescriptionDoc) {
      const rxItemIds = rxItems.map((i) => i.medicine._id);
      prescriptionDoc.purchasedMedicines.push(...rxItemIds);
      await prescriptionDoc.save();
    }

    if (dto.selectedMedicineIds && dto.selectedMedicineIds.length > 0) {
      const remainingItems = allValid
        .filter(
          (i) => !dto.selectedMedicineIds!.includes(i.medicine._id.toString())
        )
        .map((i) => ({ medicine: i.medicine._id, quantity: i.quantity }));
      await CartModel.findOneAndUpdate(
        { user: userId },
        { items: remainingItems }
      );
    } else {
      await CartModel.findOneAndUpdate({ user: userId }, { items: [] });
    }

    return order;
  }

  async updateContactPhone(orderId: string, userId: string, contactPhone: string) {
    if (!Types.ObjectId.isValid(orderId)) throw ApiError.notFound("Order not found");

    const order = await OrderModel.findOne({ _id: orderId, user: userId });
    if (!order) throw ApiError.notFound("Order not found");

    // Only allow editing before the order ships — once it's on the way,
    // changing the contact number could misdirect the delivery.
    const lockedStatuses = ["SHIPPED", "DELIVERED", "CANCELLED"];
    if (lockedStatuses.includes(order.status)) {
      throw ApiError.badRequest(
        `Contact number can no longer be changed — order is already ${order.status.toLowerCase()}.`
      );
    }

    order.contactPhone = contactPhone;
    await order.save();
    return order;
  }

  async listMine(userId: string) {
    return OrderModel.find({ user: userId })
      .sort({ createdAt: -1 })
      .populate("items.medicine", "name slug")
      .populate("prescription", "status");
  }

  async getById(orderId: string, userId: string, isAdmin: boolean) {
    if (!Types.ObjectId.isValid(orderId))
      throw ApiError.notFound("Order not found");
    const query = isAdmin ? { _id: orderId } : { _id: orderId, user: userId };
    const order = await OrderModel.findOne(query)
      .populate("items.medicine", "name slug imageUrl")
      .populate("prescription", "status originalName authorizedMedicines")
      .populate("statusHistory.updatedBy", "name role");
    if (!order) throw ApiError.notFound("Order not found");
    return order;
  }

  /** Public tracking ,only tracking number needed, no auth */
  async getByTrackingNumber(trackingNumber: string) {
    const order = await OrderModel.findOne({
      trackingNumber: trackingNumber.toUpperCase(),
    })
      .populate("statusHistory.updatedBy", "name role")
      .select(
        "trackingNumber status statusHistory totalAmount deliveryAddress paymentMethod paymentStatus items createdAt updatedAt"
      );
    if (!order) throw ApiError.notFound("Tracking number not found");
    return order;
  }

  async advance(orderId: string, dto: AdvanceOrderDTO, adminId: string) {
    if (!Types.ObjectId.isValid(orderId))
      throw ApiError.notFound("Order not found");
    const order = await OrderModel.findById(orderId);
    if (!order) throw ApiError.notFound("Order not found");

    const allowed = getTransitions(order)[order.status] ?? [];
    if (!allowed.includes(dto.status))
      throw ApiError.conflict(
        `Cannot move from ${order.status} to ${dto.status}`
      );

    order.status = dto.status;
    order.statusHistory.push({
      status: dto.status,
      timestamp: new Date(),
      note: dto.note,
      updatedBy: new Types.ObjectId(adminId),
    });

    if (dto.status === "DELIVERED" && order.paymentMethod === "cod") {
      order.paymentStatus = "PAID";
    }

    await order.save();
    return order;
  }

  async cancelByCustomer(orderId: string, userId: string, reason?: string) {
    if (!Types.ObjectId.isValid(orderId))
      throw ApiError.notFound("Order not found");
    const order = await OrderModel.findOne({ _id: orderId, user: userId });
    if (!order) throw ApiError.notFound("Order not found");

    const cancellable = ["PLACED", "PAID", "PROCESSING"];
    if (!cancellable.includes(order.status))
      throw ApiError.conflict(
        "Orders can only be cancelled before they are shipped."
      );

    order.status = "CANCELLED";
    order.cancelledBy = "customer";
    order.cancelReason = reason;
    order.statusHistory.push({
      status: "CANCELLED",
      timestamp: new Date(),
      note: reason ? `Cancelled by customer: ${reason}` : "Cancelled by customer",
    });

    // If the order was already paid online, auto-create a refund request
    if (order.paymentStatus === "PAID") {
      order.refundStatus = "REQUESTED";
      order.refundReason =
        reason
          ? `Auto-refund on cancellation: ${reason}`
          : "Auto-refund on order cancellation";
      order.refundRequestedAt = new Date();

      logAudit({
        user: new Types.ObjectId(userId),
        action: "REFUND_REQUESTED",
        detail: `Order ${orderId}  auto-refund on cancellation`,
      });
    }

    // Restore stock
    for (const item of order.items) {
      await MedicineModel.findByIdAndUpdate(item.medicine, {
        $inc: { stock: item.quantity },
      });
    }

    await order.save();
    return order;
  }

  async cancelByAdmin(orderId: string, adminId: string, reason?: string) {
    if (!Types.ObjectId.isValid(orderId))
      throw ApiError.notFound("Order not found");
    const order = await OrderModel.findById(orderId);
    if (!order) throw ApiError.notFound("Order not found");
    if (order.status === "DELIVERED")
      throw ApiError.conflict("Delivered orders cannot be cancelled.");
    if (order.status === "CANCELLED")
      throw ApiError.conflict("Order is already cancelled.");

    order.status = "CANCELLED";
    order.cancelledBy = "admin";
    order.cancelReason = reason;
    order.statusHistory.push({
      status: "CANCELLED",
      timestamp: new Date(),
      note: reason ? `Cancelled by admin: ${reason}` : "Cancelled by admin",
      updatedBy: new Types.ObjectId(adminId),
    });

    for (const item of order.items) {
      await MedicineModel.findByIdAndUpdate(item.medicine, {
        $inc: { stock: item.quantity },
      });
    }

    await order.save();
    return order;
  }

  async adminList(page: number, limit: number, status?: string) {
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    const total = await OrderModel.countDocuments(filter);
    const items = await OrderModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("user", "name email")
      .populate("prescription", "status");
    return { items, total, page, pages: Math.ceil(total / limit) };
  }
}