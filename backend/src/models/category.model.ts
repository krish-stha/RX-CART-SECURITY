import { Schema, model, Document, Types } from "mongoose";

export interface ICategory extends Document<Types.ObjectId> {
  name: string;
  slug: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

export const CategoryModel = model<ICategory>("Category", categorySchema);