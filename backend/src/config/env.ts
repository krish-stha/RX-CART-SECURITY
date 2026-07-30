import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform(
    (value) =>
      value || undefined
  );

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce.number().default(5000),

  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),

  CLIENT_URL: z.string().url().default("http://localhost:3000"),

  JWT_ACCESS_SECRET: z
    .string()
    .min(32, "JWT_ACCESS_SECRET must contain at least 32 characters"),

  JWT_REFRESH_SECRET: z
    .string()
    .min(32, "JWT_REFRESH_SECRET must contain at least 32 characters"),

  ACCESS_TOKEN_TTL: z.string().default("15m"),

  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().default(7),

  FILE_ENCRYPTION_KEY: z
    .string()
    .length(64, "FILE_ENCRYPTION_KEY must contain exactly 64 characters"),

  CAPTCHA_SECRET: z
    .string()
    .min(32, "CAPTCHA_SECRET must contain at least 32 characters"),

  SMTP_HOST: optionalText,

  SMTP_PORT: z.coerce
    .number()
    .int()
    .positive()
    .default(587),

  SMTP_SECURE: z
    .enum(["true", "false"])
    .default("false")
    .transform(
      (value) =>
        value === "true"
    ),

  SMTP_USER: optionalText,

  SMTP_PASS: optionalText,

  SMTP_FROM: optionalText,

  ESEWA_MERCHANT_CODE: z.string().default("EPAYTEST"),

  ESEWA_SECRET_KEY: z.string().default("8gBm/:&EnhH.1/q"),

  ESEWA_FORM_URL: z
    .string()
    .default("https://rc-epay.esewa.com.np/api/epay/main/v2/form"),

  ESEWA_STATUS_URL: z
    .string()
    .default(
      "https://rc-epay.esewa.com.np/api/epay/transaction/status/"
    ),

  KHALTI_BASE_URL: z.string().default("https://dev.khalti.com/api/v2"),

  KHALTI_SECRET_KEY: z.string().default(""),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("âŒ Invalid environment configuration:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

export const isProd = env.NODE_ENV === "production";
