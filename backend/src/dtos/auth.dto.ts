import { z } from "zod";

const captchaIdSchema = z
  .string()
  .trim()
  .regex(
    /^[a-f0-9]{48}$/i,
    "A valid security challenge is required"
  );

const captchaAnswerSchema = z
  .string()
  .trim()
  .regex(/^\d{1,3}$/, "Enter a valid security answer");

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(100),

    email: z
      .string()
      .trim()
      .email()
      .max(254),

    password: z
  .string()
  .min(
    12,
    "Password must contain at least 12 characters"
  )
  .max(
    128,
    "Password cannot contain more than 128 characters"
  )
  .regex(
    /[A-Z]/,
    "Password must contain an uppercase letter"
  )
  .regex(
    /[a-z]/,
    "Password must contain a lowercase letter"
  )
  .regex(
    /[0-9]/,
    "Password must contain a number"
  )
  .regex(
    /[^A-Za-z0-9]/,
    "Password must contain a special character"
  )
  .regex(
    /^\S+$/,
    "Password cannot contain spaces"
  ),
  })
  .strict();
export const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Enter a valid email address")
      .max(254, "Email address is too long"),

    password: z
      .string()
      .min(1, "Password is required")
      .max(128, "Password is too long"),

    /*
     * These remain optional at DTO level.
     *
     * The controller requires them only when the server-side failed-login
     * counter has reached the CAPTCHA threshold.
     */
    captchaId: captchaIdSchema.optional(),

    captchaAnswer: captchaAnswerSchema.optional(),
  })
  .strict();

export type RegisterDTO = z.infer<typeof registerSchema>;

export type LoginDTO = z.infer<typeof loginSchema>;