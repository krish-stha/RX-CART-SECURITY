import { z } from "zod";

export const requestRefundSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(10, "Please explain why you want a refund (min 10 characters)")
      .max(1000),
  })
  .strict();

export const processRefundSchema = z
  .object({
    action: z.enum(["approve", "reject", "complete"]),
    refundAmount: z.coerce.number().positive().optional(),
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export type RequestRefundDTO = z.infer<typeof requestRefundSchema>;
export type ProcessRefundDTO = z.infer<typeof processRefundSchema>;