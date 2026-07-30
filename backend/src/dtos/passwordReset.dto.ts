import { z } from "zod";

export const forgotPasswordSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Enter a valid email address")
      .max(254, "Email address is too long"),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z
      .string()
      .trim()
      .regex(
        /^[a-f0-9]{64}$/i,
        "The password reset link is invalid"
      ),

    newPassword: z
      .string()
      .min(
        12,
        "New password must contain at least 12 characters"
      )
      .max(
        128,
        "New password cannot contain more than 128 characters"
      ),

    confirmPassword: z
      .string()
      .min(
        1,
        "Confirm your new password"
      )
      .max(
        128,
        "Password confirmation is too long"
      ),
  })
  .strict()
  .superRefine(
    (
      value,
      context
    ) => {
      if (
        value.newPassword !==
        value.confirmPassword
      ) {
        context.addIssue({
          code:
            z.ZodIssueCode.custom,

          path: [
            "confirmPassword",
          ],

          message:
            "New password and confirmation do not match",
        });
      }
    }
  );

export type ForgotPasswordDTO =
  z.infer<
    typeof forgotPasswordSchema
  >;

export type ResetPasswordDTO =
  z.infer<
    typeof resetPasswordSchema
  >;
