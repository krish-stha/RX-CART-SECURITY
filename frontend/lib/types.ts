export type Role = "customer" | "pharmacist" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  mfaEnabled: boolean;
  avatar?: string;
  passwordExpired: boolean;
  passwordExpiresAt: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface Medicine {
  _id: string;
  name: string;
  slug: string;
  genericName: string;
  description: string;
  category: { _id: string; name: string; slug: string };
  price: number;
  stock: number;
  requiresPrescription: boolean;
  maxQtyPerOrder: number;
  maxQtyPer30Days?: number;
  dosageForm: string;
  strength?: string;
  imageUrl?: string;
  isActive: boolean;
}

export interface CartItem {
  medicine: Medicine;
  quantity: number;
}

export interface Cart {
  items: CartItem[];
}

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

export interface StatusEvent {
  status: OrderStatus;
  timestamp: string;
  note?: string;
  updatedBy?: { name: string; role: string };
}

export interface OrderItem {
  medicine: { _id: string; name: string; slug: string; imageUrl?: string } | string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  _id: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  statusHistory?: StatusEvent[];
  prescription?: { _id: string; status: string; originalName?: string } | string;
  deliveryAddress: string;
  contactPhone: string;
  trackingNumber?: string;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paymentRef?: string;
  cancelledBy?: "customer" | "admin";
  cancelReason?: string;
  refundStatus?: RefundStatus;
  refundReason?: string;
  refundAmount?: number;
  refundNote?: string;
  refundRequestedAt?: string;
  refundedAt?: string;
  createdAt: string;
}

export type PrescriptionStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface Prescription {
  id: string;
  customer?: { name: string; email: string };
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  status: PrescriptionStatus;
  authorizedMedicines?: { id: string; name?: string; slug?: string }[];
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  consumed?: boolean;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface AuditLog {
  _id: string;
  user?: { name: string; email: string; role: string };
  email?: string;
  action: string;
  ip?: string;
  userAgent?: string;
  detail?: string;
  createdAt: string;
}