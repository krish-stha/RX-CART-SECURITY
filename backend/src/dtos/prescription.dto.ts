import { z } from "zod";

export const reviewSchema = z
  .object({
    action: z.enum(["approve", "reject"]),
    reason: z.string().trim().min(3).max(500).optional(),
    authorizedMedicineIds: z
      .array(z.string().regex(/^[a-f0-9]{24}$/i))
      .max(50)
      .optional(),
  })
  .strict()
  .refine((d) => d.action !== "reject" || !!d.reason, {
    message: "A reason is required when rejecting a prescription",
    path: ["reason"],
  })
  .refine(
    (d) =>
      d.action !== "approve" ||
      (d.authorizedMedicineIds && d.authorizedMedicineIds.length > 0),
    {
      message: "Select at least one medicine this prescription authorizes",
      path: ["authorizedMedicineIds"],
    }
  );

export const queueQuery = z
  .object({
    status: z.enum(["PENDING", "APPROVED", "REJECTED"]).default("PENDING"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();

export type ReviewDTO = z.infer<typeof reviewSchema>;
export type QueueQuery = z.infer<typeof queueQuery>;