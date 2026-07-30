import { model, Schema, type Document } from "mongoose";

export interface ILoginAttempt extends Document {
  identifierHash: string;
  failedAttempts: number;
  lockUntil?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const loginAttemptSchema = new Schema<ILoginAttempt>(
  {
    identifierHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    failedAttempts: {
      type: Number,
      default: 0,
      min: 0,
    },

    lockUntil: {
      type: Date,
      default: undefined,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

/*
 * Automatically remove old login-attempt records after 24 hours.
 *
 * This prevents the collection from growing permanently because records
 * are also created for unknown email addresses.
 */
loginAttemptSchema.index(
  {
    updatedAt: 1,
  },
  {
    expireAfterSeconds: 24 * 60 * 60,
  }
);

export const LoginAttemptModel = model<ILoginAttempt>(
  "LoginAttempt",
  loginAttemptSchema
);