import { z } from "zod";

/** 6-digit TOTP code only (setup verification & disable). */
export const totpCodeSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Code must be 6 digits"),
});

/** Login step 2: 6-digit TOTP OR 10-char backup code. */
export const mfaLoginSchema = z.object({
  mfaToken: z.string().min(1, "MFA token is required"),
  code: z
    .string()
    .trim()
    .regex(/^(\d{6}|[a-fA-F0-9]{10})$/, "Invalid code format"),
});

export const mfaDisableSchema = z.object({
  password: z.string().min(1, "Password is required").max(128),
  code: z.string().trim().regex(/^\d{6}$/, "Code must be 6 digits"),
});

export type MfaLoginDTO = z.infer<typeof mfaLoginSchema>;
export type MfaDisableDTO = z.infer<typeof mfaDisableSchema>;