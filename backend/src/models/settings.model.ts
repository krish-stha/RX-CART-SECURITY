import { Schema, model, Document } from "mongoose";

export interface ISettings extends Document {
  companyName: string;
  tagline: string;
  logo?: string;
  supportEmail: string;
  supportPhone: string;
  address: string;
  payments: {
    cod: boolean;
    esewa: boolean;
    khalti: boolean;
  };
  updatedAt: Date;
}

const settingsSchema = new Schema<ISettings>(
  {
    companyName: { type: String, default: "RxCart", maxlength: 100 },
    tagline: {
      type: String,
      default: "Your pharmacy, without the queue.",
      maxlength: 200,
    },
    logo: { type: String, maxlength: 500000 },
    supportEmail: { type: String, default: "support@rxcart.com", maxlength: 254 },
    supportPhone: { type: String, default: "+977-1-4000000", maxlength: 40 },
    address: { type: String, default: "Kathmandu, Nepal", maxlength: 300 },
    payments: {
      cod: { type: Boolean, default: true },
      esewa: { type: Boolean, default: true },
      khalti: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export const SettingsModel = model<ISettings>("Settings", settingsSchema);

export const getSettings = async () => {
  let doc = await SettingsModel.findOne();
  if (!doc) doc = await SettingsModel.create({});
  return doc;
};