import { z } from "zod";

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(
        1,
        "Current password is required"
      )
      .max(
        128,
        "Current password is too long"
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

      if (
        value.currentPassword ===
        value.newPassword
      ) {
        context.addIssue({
          code:
            z.ZodIssueCode.custom,

          path: [
            "newPassword",
          ],

          message:
            "New password must be different from your current password",
        });
      }
    }
  );

export type ChangePasswordDTO =
  z.infer<
    typeof changePasswordSchema
  >;