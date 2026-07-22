import { Schema, model, Document, Types } from "mongoose";

export type OrderStatus =
  | "PLACED"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type RefundStatus =
  | "NONE"
  | "REQUESTED"
  | "APPROVED"
  | "PROCESSING"
  | "COMPLETED"
  | "REJECTED";

export type PaymentMethod = "cod" | "esewa" | "khalti";
export type PaymentStatus = "UNPAID" | "PAID" | "FAILED" | "REFUNDED";

export interface IStatusEvent {
  status: OrderStatus;
  timestamp: Date;
  note?: string;
  updatedBy?: Types.ObjectId;
}

export interface IOrderItem {
  medicine: Types.ObjectId;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface IOrder extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  items: IOrderItem[];
  totalAmount: number;
  status: OrderStatus;
  statusHistory: IStatusEvent[];
  prescription?: Types.ObjectId;
  deliveryAddress: string;
  contactPhone: string;
  trackingNumber?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef?: string;
  cancelledBy?: "customer" | "admin";
  cancelReason?: string;
  refundStatus: RefundStatus;
  refundReason?: string;
  refundAmount?: number;
  refundNote?: string;
  refundRequestedAt?: Date;
  refundedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const statusEventSchema = new Schema<IStatusEvent>(
  {
    status: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    note: { type: String, maxlength: 500 },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { _id: false }
);

const orderItemSchema = new Schema<IOrderItem>(
  {
    medicine: { type: Schema.Types.ObjectId, ref: "Medicine", required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    items: { type: [orderItemSchema], required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["PLACED", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"],
      default: "PLACED",
      index: true,
    },
    statusHistory: { type: [statusEventSchema], default: [] },
    prescription: { type: Schema.Types.ObjectId, ref: "Prescription" },
    deliveryAddress: { type: String, required: true, maxlength: 500 },
    contactPhone: { type: String, required: true, maxlength: 20 },
    trackingNumber: { type: String, maxlength: 100 },
    paymentMethod: {
      type: String,
      enum: ["cod", "esewa", "khalti"],
      default: "cod",
    },
    paymentStatus: {
      type: String,
      enum: ["UNPAID", "PAID", "FAILED", "REFUNDED"],
      default: "UNPAID",
    },
    paymentRef: { type: String },
    cancelledBy: { type: String, enum: ["customer", "admin"] },
    cancelReason: { type: String, maxlength: 500 },
    refundStatus: {
      type: String,
      enum: ["NONE", "REQUESTED", "APPROVED", "PROCESSING", "COMPLETED", "REJECTED"],
      default: "NONE",
      index: true,
    },
    refundReason: { type: String, maxlength: 1000 },
    refundAmount: { type: Number, min: 0 },
    refundNote: { type: String, maxlength: 500 },
    refundRequestedAt: { type: Date },
    refundedAt: { type: Date },
  },
  { timestamps: true }
);

export const OrderModel = model<IOrder>("Order", orderSchema);