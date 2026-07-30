import { Schema, model, type Document, type Types } from "mongoose";

export type IpRuleAction = "allow" | "block";

export interface IIpAccessRule extends Document<Types.ObjectId> {
  network: string;
  family: 4 | 6;
  prefix: number;
  action: IpRuleAction;
  priority: number;
  enabled: boolean;
  expiresAt?: Date;
  note?: string;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IIpAccessRule>(
  {
    network: { type: String, required: true, trim: true },
    family: { type: Number, enum: [4, 6], required: true },
    prefix: { type: Number, required: true },
    action: { type: String, enum: ["allow", "block"], required: true },
    priority: { type: Number, min: 0, max: 1000, default: 100 },
    enabled: { type: Boolean, default: true },
    expiresAt: { type: Date },
    note: { type: String, trim: true, maxlength: 300 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, versionKey: false }
);

schema.index({ enabled: 1, priority: -1, expiresAt: 1 });
schema.index({ network: 1, action: 1 }, { unique: true });

export const IpAccessRuleModel = model<IIpAccessRule>(
  "IpAccessRule",
  schema
);