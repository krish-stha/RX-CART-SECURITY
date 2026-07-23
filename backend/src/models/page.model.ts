import { Schema, model, Document } from "mongoose";

export type PageSlug = "about" | "privacy" | "terms";

export interface IPage extends Document {
  slug: PageSlug;
  data: Record<string, unknown>; // structured content, shape depends on slug
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const pageSchema = new Schema<IPage>(
  {
    slug: {
      type: String,
      enum: ["about", "privacy", "terms"],
      required: true,
      unique: true,
    },
    data: { type: Schema.Types.Mixed, required: true },
    updatedBy: { type: String },
  },
  { timestamps: true }
);

export const PageModel = model<IPage>("Page", pageSchema);