import crypto from "crypto";

import {
  env,
  isProd,
} from "../config/env";

const CSRF_COOKIE_NAME =
  "csrfToken";

const TOKEN_BYTES = 32;

const csrfSecret = crypto
  .createHash("sha256")
  .update(
    `csrf:${env.JWT_ACCESS_SECRET}`
  )
  .digest();

const fingerprint = (
  accessToken: string
): string => {
  return crypto
    .createHash("sha256")
    .update(accessToken)
    .digest("base64url");
};

const signNonce = (
  nonce: string,
  accessToken: string
): string => {
  return crypto
    .createHmac(
      "sha256",
      csrfSecret
    )
    .update(
      `${nonce}.${fingerprint(
        accessToken
      )}`
    )
    .digest("base64url");
};

export const csrfCookieName =
  CSRF_COOKIE_NAME;

export const csrfCookieOptions = {
  httpOnly: false,
  secure: isProd,
  sameSite: "lax" as const,
  path: "/",
  priority: "medium" as const,
  maxAge:
    env.REFRESH_TOKEN_TTL_DAYS *
    24 *
    60 *
    60 *
    1000,
};

export const createCsrfToken = (
  accessToken: string
): string => {
  const nonce = crypto
    .randomBytes(TOKEN_BYTES)
    .toString("base64url");

  return `${nonce}.${signNonce(
    nonce,
    accessToken
  )}`;
};

export const verifyCsrfToken = (
  token: string,
  accessToken: string
): boolean => {
  const parts = token.split(".");

  if (parts.length !== 2) {
    return false;
  }

  const [
    nonce,
    suppliedSignature,
  ] = parts;

  if (
    !nonce ||
    !suppliedSignature
  ) {
    return false;
  }

  const expectedSignature =
    signNonce(
      nonce,
      accessToken
    );

  const supplied = Buffer.from(
    suppliedSignature,
    "utf8"
  );

  const expected = Buffer.from(
    expectedSignature,
    "utf8"
  );

  return (
    supplied.length ===
      expected.length &&
    crypto.timingSafeEqual(
      supplied,
      expected
    )
  );
};

