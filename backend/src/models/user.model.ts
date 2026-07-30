import {
  Schema,
  model,
  type Document,
  type Types,
} from "mongoose";

import argon2 from "argon2";

export type UserRole =
  | "customer"
  | "pharmacist"
  | "admin";

export interface ISession {
  jtiHash: string;
  expiresAt: Date;
  createdAt: Date;
  ip?: string;
  userAgent?: string;
}

export interface IUser
  extends Document<Types.ObjectId> {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  avatar?: string;

  mfa: {
    enabled: boolean;
    secret?: string;
    backupCodes: string[];
  };

  failedLoginAttempts: number;
  lockUntil?: Date;

  passwordChangedAt: Date;
  passwordExpiresAt: Date;

  sessions: ISession[];

  createdAt: Date;
  updatedAt: Date;

  verifyPassword(
    candidate: string
  ): Promise<boolean>;

  isPasswordExpired(): boolean;
}

const PASSWORD_EXPIRY_DAYS = 90;

const createPasswordExpiryDate =
  (): Date => {
    return new Date(
      Date.now() +
        PASSWORD_EXPIRY_DAYS *
          24 *
          60 *
          60 *
          1000
    );
  };

const sessionSchema =
  new Schema<ISession>(
    {
      jtiHash: {
        type: String,
        required: true,
      },

      expiresAt: {
        type: Date,
        required: true,
      },

      createdAt: {
        type: Date,
        default: Date.now,
      },

      ip: {
        type: String,
      },

      userAgent: {
        type: String,
      },
    },
    {
      _id: false,
    }
  );

const userSchema =
  new Schema<IUser>(
    {
      name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100,
      },

      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        maxlength: 254,
      },

      passwordHash: {
        type: String,
        required: true,
        select: false,
      },

      role: {
        type: String,
        enum: [
          "customer",
          "pharmacist",
          "admin",
        ],
        default: "customer",
      },

      avatar: {
        type: String,
        maxlength: 500000,
      },

      mfa: {
        enabled: {
          type: Boolean,
          default: false,
        },

        secret: {
          type: String,
          select: false,
        },

        backupCodes: {
          type: [String],
          default: [],
          select: false,
        },
      },

      failedLoginAttempts: {
        type: Number,
        default: 0,
      },

      lockUntil: {
        type: Date,
      },

      passwordChangedAt: {
        type: Date,
        default: Date.now,
      },

      passwordExpiresAt: {
        type: Date,
        default:
          createPasswordExpiryDate,
      },

      sessions: {
        type: [sessionSchema],
        default: [],
        select: false,
      },
    },
    {
      timestamps: true,
    }
  );

userSchema.methods.verifyPassword =
  function (
    this: IUser,
    candidate: string
  ): Promise<boolean> {
    return argon2.verify(
      this.passwordHash,
      candidate
    );
  };

userSchema.methods.isPasswordExpired =
  function (
    this: IUser
  ): boolean {
    return (
      this.passwordExpiresAt.getTime() <=
      Date.now()
    );
  };

export const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

export const hashPassword = (
  plain: string
): Promise<string> => {
  return argon2.hash(
    plain,
    ARGON2_OPTIONS
  );
};

export const getPasswordExpiryDate =
  (): Date => {
    return createPasswordExpiryDate();
  };

export const UserModel =
  model<IUser>(
    "User",
    userSchema
  );