import { z } from "zod";

export const listSecurityAlertsQuery =
  z.object({
    page: z.coerce
      .number()
      .int()
      .min(1)
      .default(1),
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .default(25),
    severity: z
      .enum([
        "low",
        "medium",
        "high",
        "critical",
      ])
      .optional(),
    status: z
      .enum([
        "unread",
        "read",
        "dismissed",
      ])
      .optional(),
    type: z.string().trim().optional(),
    search: z
      .string()
      .trim()
      .max(120)
      .optional(),
  });

export type ListSecurityAlertsQuery =
  z.infer<typeof listSecurityAlertsQuery>;