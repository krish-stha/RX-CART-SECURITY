import {
  model,
  Schema,
  type Document,
  type Types,
} from "mongoose";

export interface IPasswordHistory extends Document {
  user: Types.ObjectId;
  passwordHash: string;
  createdAt: Date;
}

const passwordHistorySchema =
  new Schema<IPasswordHistory>(
    {
      user: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
      },

      passwordHash: {
        type: String,
        required: true,
        select: false,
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

/*
 * Fast retrieval of the latest password hashes for one user.
 */
passwordHistorySchema.index({
  user: 1,
  createdAt: -1,
});

/*
 * Password-history evidence is retained for one year.
 *
 * Only the five newest hashes are actively used for password-reuse checks.
 */
passwordHistorySchema.index(
  {
    createdAt: 1,
  },
  {
    expireAfterSeconds:
      365 * 24 * 60 * 60,
  }
);

export const PasswordHistoryModel =
  model<IPasswordHistory>(
    "PasswordHistory",
    passwordHistorySchema
  );