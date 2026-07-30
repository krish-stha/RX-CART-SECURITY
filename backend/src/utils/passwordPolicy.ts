import { ApiError } from "./apiError";

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 128;

const COMMON_PASSWORDS = new Set([
  "password",
  "password123",
  "password123!",
  "qwerty",
  "qwerty123",
  "qwerty123!",
  "admin",
  "admin123",
  "admin123!",
  "letmein",
  "welcome",
  "welcome123",
  "12345678",
  "123456789",
  "1234567890",
  "iloveyou",
  "changeme",
]);

export interface PasswordPolicyContext {
  email?: string;
  name?: string;
}

const normalizeComparableValue = (
  value: string
): string => {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
};

export const validatePasswordPolicy = (
  password: string,
  context: PasswordPolicyContext = {}
): void => {
  if (
    password.length <
    MIN_PASSWORD_LENGTH
  ) {
    throw ApiError.badRequest(
      `Password must contain at least ${MIN_PASSWORD_LENGTH} characters`
    );
  }

  if (
    password.length >
    MAX_PASSWORD_LENGTH
  ) {
    throw ApiError.badRequest(
      `Password cannot contain more than ${MAX_PASSWORD_LENGTH} characters`
    );
  }

  if (!/[A-Z]/.test(password)) {
    throw ApiError.badRequest(
      "Password must contain at least one uppercase letter"
    );
  }

  if (!/[a-z]/.test(password)) {
    throw ApiError.badRequest(
      "Password must contain at least one lowercase letter"
    );
  }

  if (!/[0-9]/.test(password)) {
    throw ApiError.badRequest(
      "Password must contain at least one number"
    );
  }

  if (
    !/[^A-Za-z0-9]/.test(password)
  ) {
    throw ApiError.badRequest(
      "Password must contain at least one special character"
    );
  }

  if (/\s/.test(password)) {
    throw ApiError.badRequest(
      "Password cannot contain spaces"
    );
  }

  if (
    /(.)\1{3,}/.test(password)
  ) {
    throw ApiError.badRequest(
      "Password cannot contain four repeated characters"
    );
  }

  if (
    /(?:0123|1234|2345|3456|4567|5678|6789|7890)/.test(
      password
    )
  ) {
    throw ApiError.badRequest(
      "Password cannot contain an obvious number sequence"
    );
  }

  if (
    /(?:abcd|bcde|cdef|defg|efgh|fghi|ghij|hijk|ijkl|qwerty)/i.test(
      password
    )
  ) {
    throw ApiError.badRequest(
      "Password cannot contain an obvious keyboard or letter sequence"
    );
  }

  const normalizedPassword =
    normalizeComparableValue(password);

  if (
    COMMON_PASSWORDS.has(
      password.toLowerCase()
    ) ||
    COMMON_PASSWORDS.has(
      normalizedPassword
    )
  ) {
    throw ApiError.badRequest(
      "Choose a less common password"
    );
  }

  const normalizedEmail =
    context.email
      ? normalizeComparableValue(
          context.email.split("@")[0] ?? ""
        )
      : "";

  if (
    normalizedEmail.length >= 3 &&
    normalizedPassword.includes(
      normalizedEmail
    )
  ) {
    throw ApiError.badRequest(
      "Password cannot contain your email name"
    );
  }

  const nameParts =
    context.name
      ?.toLowerCase()
      .split(/\s+/)
      .map(normalizeComparableValue)
      .filter(
        (part) => part.length >= 3
      ) ?? [];

  for (const namePart of nameParts) {
    if (
      normalizedPassword.includes(
        namePart
      )
    ) {
      throw ApiError.badRequest(
        "Password cannot contain your name"
      );
    }
  }
};