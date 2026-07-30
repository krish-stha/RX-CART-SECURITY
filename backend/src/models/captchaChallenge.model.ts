import { model, Schema, type Document } from "mongoose";

export interface ICaptchaChallenge extends Document {
  challengeId: string;
  answerHash: string;
  ipHash: string;
  expiresAt: Date;
  createdAt: Date;
}

const captchaChallengeSchema = new Schema<ICaptchaChallenge>(
  {
    challengeId: {
      type: String,
      required: true,
      unique: true,
    },

    answerHash: {
      type: String,
      required: true,
      select: false,
    },

    ipHash: {
      type: String,
      required: true,
      index: true,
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

/*
 * MongoDB automatically deletes expired CAPTCHA challenges.
 *
 * Verification also checks expiresAt directly because MongoDB's TTL cleanup
 * does not always run immediately after a document expires.
 */
captchaChallengeSchema.index(
  {
    expiresAt: 1,
  },
  {
    expireAfterSeconds: 0,
  }
);

export const CaptchaChallengeModel = model<ICaptchaChallenge>(
  "CaptchaChallenge",
  captchaChallengeSchema
);