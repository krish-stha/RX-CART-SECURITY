import { Schema, model, Document, Types } from "mongoose";

export interface ICartItem {
  medicine: Types.ObjectId;
  quantity: number;
}

export interface ICart extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  items: ICartItem[];
  updatedAt: Date;
}

const cartItemSchema = new Schema<ICartItem>(
  {
    medicine: { type: Schema.Types.ObjectId, ref: "Medicine", required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const cartSchema = new Schema<ICart>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    items: { type: [cartItemSchema], default: [] },
  },
  { timestamps: true }
);

export const CartModel = model<ICart>("Cart", cartSchema);