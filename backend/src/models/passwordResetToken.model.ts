import {
  model,
  Schema,
  type Document,
  type Types,
} from "mongoose";

export interface IPasswordResetToken
  extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
}

const passwordResetTokenSchema =
  new Schema<IPasswordResetToken>(
    {
      user: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
      },

      tokenHash: {
        type: String,
        required: true,
        unique: true,
        select: false,
      },

      expiresAt: {
        type: Date,
        required: true,
      },

      createdAt: {
        type: Date,
        default: Date.now,
      },
    },
    {
      versionKey: false,
    }
  );

passwordResetTokenSchema.index(
  {
    expiresAt: 1,
  },
  {
    expireAfterSeconds: 0,
  }
);

passwordResetTokenSchema.index({
  user: 1,
  createdAt: -1,
});

export const PasswordResetTokenModel =
  model<IPasswordResetToken>(
    "PasswordResetToken",
    passwordResetTokenSchema
  );