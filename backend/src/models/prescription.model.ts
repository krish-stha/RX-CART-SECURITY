import { Schema, model, Document, Types } from "mongoose";

export type PrescriptionStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface IPrescription extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  status: PrescriptionStatus;
  authorizedMedicines: Types.ObjectId[];
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;
  purchasedMedicines: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const prescriptionSchema = new Schema<IPrescription>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    originalName: { type: String, required: true, maxlength: 255 },
    storedName: { type: String, required: true, unique: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    authorizedMedicines: [{ type: Schema.Types.ObjectId, ref: "Medicine" }],
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    rejectionReason: { type: String, maxlength: 500 },
    purchasedMedicines: [{ type: Schema.Types.ObjectId, ref: "Medicine" }],
  },
  { timestamps: true }
);

export const PrescriptionModel = model<IPrescription>("Prescription", prescriptionSchema);