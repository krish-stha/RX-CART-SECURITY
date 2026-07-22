import { z } from "zod";

export const updateSettingsSchema = z
  .object({
    companyName: z.string().trim().min(1).max(100),
    tagline: z.string().trim().max(200),
    supportEmail: z.string().trim().email().max(254),
    supportPhone: z.string().trim().max(40),
    address: z.string().trim().max(300),
    payments: z.object({
      cod: z.boolean(),
      esewa: z.boolean(),
      khalti: z.boolean(),
    }),
  })
  .strict();

export const updatePageSchema = z
  .object({
    title: z.string().trim().min(1).max(150),
    body: z.string().trim().max(50000),
  })
  .strict();

export type UpdateSettingsDTO = z.infer<typeof updateSettingsSchema>;
export type UpdatePageDTO = z.infer<typeof updatePageSchema>;