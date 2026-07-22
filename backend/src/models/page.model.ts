import { Schema, model, Document } from "mongoose";

export interface IPage extends Document {
  slug: string;
  title: string;
  body: string;
  updatedAt: Date;
}

const pageSchema = new Schema<IPage>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true },
    title: { type: String, required: true, maxlength: 150 },
    body: { type: String, default: "", maxlength: 50000 },
  },
  { timestamps: true }
);

export const PageModel = model<IPage>("Page", pageSchema);

const DEFAULTS: Record<string, { title: string; body: string }> = {
  about: {
    title: "About RxCart",
    body: "RxCart is a licensed online pharmacy delivering over-the-counter and prescription medicines with pharmacist-verified safety. Every prescription is reviewed by a registered pharmacist before dispatch, and all medical documents are encrypted and access-controlled.",
  },
  privacy: {
    title: "Privacy Policy",
    body: "We collect only the data needed to fulfil your orders and verify prescriptions. Medical documents are encrypted at rest and visible only to you and the reviewing pharmacist. We never sell your data. Audit logs of document access are retained for 90 days and then automatically deleted.",
  },
  terms: {
    title: "Terms & Conditions",
    body: "By using RxCart you agree to provide accurate information, to upload only prescriptions issued to you, and to comply with quantity limits on controlled medicines. Prescription medicines are dispensed only after pharmacist approval. Misuse of the service may result in account suspension.",
  },
};

export const getPage = async (slug: string) => {
  let page = await PageModel.findOne({ slug });
  if (!page && DEFAULTS[slug]) {
    page = await PageModel.create({ slug, ...DEFAULTS[slug] });
  }
  return page;
};