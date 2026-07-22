import { Schema, model, Document } from "mongoose";

export interface IContact extends Document {
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "unread" | "read" | "replied";
  referenceCode: string;
  adminNote?: string;
  adminReply?: string;
  repliedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const contactSchema = new Schema<IContact>(
  {
    name: { type: String, required: true, maxlength: 100 },
    email: { type: String, required: true, maxlength: 254 },
    subject: { type: String, required: true, maxlength: 200 },
    message: { type: String, required: true, maxlength: 5000 },
    status: {
      type: String,
      enum: ["unread", "read", "replied"],
      default: "unread",
      index: true,
    },
    referenceCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    adminNote: { type: String, maxlength: 1000 },
    adminReply: { type: String, maxlength: 2000 },
    repliedAt: { type: Date },
  },
  { timestamps: true }
);

export const ContactModel = model<IContact>("Contact", contactSchema);