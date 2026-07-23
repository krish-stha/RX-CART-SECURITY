import { Schema, model, Document, Types } from "mongoose";

export type DosageForm =
  | "tablet"
  | "capsule"
  | "syrup"
  | "injection"
  | "inhaler"
  | "cream"
  | "drops"
  | "other";

export interface IMedicine extends Document<Types.ObjectId> {
  name: string;
  slug: string;
  genericName: string;
  description: string;
  category: Types.ObjectId;
  price: number; // NPR
  stock: number;
  requiresPrescription: boolean;
  maxQtyPerOrder: number;
  maxQtyPer30Days?: number; // controlled meds: rolling 30-day cap (enforced at order time)
  dosageForm: DosageForm;
  strength?: string; // e.g. "500 mg"
  imageUrl?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const medicineSchema = new Schema<IMedicine>(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    genericName: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    requiresPrescription: { type: Boolean, default: false, index: true },
    maxQtyPerOrder: { type: Number, default: 10, min: 1 },
    maxQtyPer30Days: { type: Number, min: 1 },
    dosageForm: {
      type: String,
      enum: [
        "tablet",
        "capsule",
        "syrup",
        "injection",
        "inhaler",
        "cream",
        "drops",
        "other",
      ],
      required: true,
    },
    strength: { type: String, trim: true, maxlength: 50 },
    imageUrl: { type: String, trim: true, maxlength: 3000000 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

medicineSchema.index({ name: 1 });
medicineSchema.index({ genericName: 1 });

export const MedicineModel = model<IMedicine>("Medicine", medicineSchema);