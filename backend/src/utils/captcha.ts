import crypto from "crypto";
import { env } from "../config/env";
import { CaptchaChallengeModel } from "../models/captchaChallenge.model";
import { ApiError } from "./apiError";

const CAPTCHA_VALIDITY_MINUTES = 5;

const CAPTCHA_VALIDITY_MS =
  CAPTCHA_VALIDITY_MINUTES * 60 * 1000;

const CAPTCHA_ERROR_MESSAGE =
  "Solve the new security question before trying again.";

export interface CaptchaChallengeResponse {
  challengeId: string;
  question: string;
  expiresInSeconds: number;
}

const createProtectedHash = (value: string): string => {
  return crypto
    .createHmac("sha256", env.CAPTCHA_SECRET)
    .update(value)
    .digest("hex");
};

const normalizeIp = (remoteIp?: string): string => {
  return remoteIp?.trim().toLowerCase() || "unknown";
};

const hashIp = (remoteIp?: string): string => {
  return createProtectedHash(
    `captcha-ip:${normalizeIp(remoteIp)}`
  );
};

const hashAnswer = (
  challengeId: string,
  answer: string
): string => {
  return createProtectedHash(
    `captcha-answer:${challengeId}:${answer}`
  );
};

const safeHashComparison = (
  left: string,
  right: string
): boolean => {
  if (
    !/^[a-f0-9]{64}$/i.test(left) ||
    !/^[a-f0-9]{64}$/i.test(right)
  ) {
    return false;
  }

  const leftBuffer = Buffer.from(left, "hex");
  const rightBuffer = Buffer.from(right, "hex");

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    leftBuffer,
    rightBuffer
  );
};

const generateMathProblem = (): {
  question: string;
  answer: number;
} => {
  const operation = crypto.randomInt(0, 2);

  if (operation === 0) {
    const firstNumber = crypto.randomInt(2, 13);
    const secondNumber = crypto.randomInt(1, 10);

    return {
      question: `${firstNumber} + ${secondNumber}`,
      answer: firstNumber + secondNumber,
    };
  }

  const firstNumber = crypto.randomInt(6, 21);

  const secondNumber = crypto.randomInt(
    1,
    firstNumber
  );

  return {
    question: `${firstNumber} − ${secondNumber}`,
    answer: firstNumber - secondNumber,
  };
};

export const createCaptchaChallenge = async (
  remoteIp?: string
): Promise<CaptchaChallengeResponse> => {
  const { question, answer } =
    generateMathProblem();

  const challengeId = crypto
    .randomBytes(24)
    .toString("hex");

  const expiresAt = new Date(
    Date.now() + CAPTCHA_VALIDITY_MS
  );

  await CaptchaChallengeModel.create({
    challengeId,

    answerHash: hashAnswer(
      challengeId,
      String(answer)
    ),

    ipHash: hashIp(remoteIp),

    expiresAt,
  });

  return {
    challengeId,
    question,
    expiresInSeconds:
      CAPTCHA_VALIDITY_MINUTES * 60,
  };
};

/*
 * The challenge is deleted before validation.
 *
 * Therefore, successful, incorrect and expired challenges cannot be replayed.
 */
export const verifyCaptcha = async (
  challengeId: string | undefined,
  answer: string | undefined,
  remoteIp?: string
): Promise<void> => {
  const normalizedChallengeId =
    challengeId?.trim() ?? "";

  const normalizedAnswer =
    answer?.trim() ?? "";

  if (
    !/^[a-f0-9]{48}$/i.test(
      normalizedChallengeId
    ) ||
    !/^\d{1,3}$/.test(normalizedAnswer)
  ) {
    throw new ApiError(
      428,
      CAPTCHA_ERROR_MESSAGE
    );
  }

  const challenge =
    await CaptchaChallengeModel.findOneAndDelete({
      challengeId: normalizedChallengeId,
    }).select("+answerHash");

  if (!challenge) {
    throw new ApiError(
      428,
      CAPTCHA_ERROR_MESSAGE
    );
  }

  const expired =
    challenge.expiresAt.getTime() <= Date.now();

  const submittedIpHash = hashIp(remoteIp);

  const submittedAnswerHash = hashAnswer(
    normalizedChallengeId,
    normalizedAnswer
  );

  const correctIp = safeHashComparison(
    challenge.ipHash,
    submittedIpHash
  );

  const correctAnswer = safeHashComparison(
    challenge.answerHash,
    submittedAnswerHash
  );

  if (
    expired ||
    !correctIp ||
    !correctAnswer
  ) {
    throw new ApiError(
      428,
      CAPTCHA_ERROR_MESSAGE
    );
  }
};