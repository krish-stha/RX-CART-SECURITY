import { z } from "zod";
import { parseNetwork } from "../utils/ip";

const networkSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .superRefine((value, ctx) => {
    try {
      parseNetwork(value);
    } catch (error) {
      ctx.addIssue({
        code: "custom",
        message: error instanceof Error ? error.message : "Invalid network",
      });
    }
  });

const optionalExpiry = z
  .union([z.string().datetime(), z.literal(""), z.null()])
  .optional();

export const createIpAccessRuleSchema = z
  .object({
    network: networkSchema,
    action: z.enum(["allow", "block"]),
    priority: z.coerce.number().int().min(0).max(1000).default(100),
    enabled: z.boolean().default(true),
    expiresAt: optionalExpiry,
    note: z.string().trim().max(300).optional().default(""),
    confirmSelfBlock: z.boolean().optional().default(false),
  })
  .strict();

export const updateIpAccessRuleSchema = createIpAccessRuleSchema
  .partial()
  .strict();

export const listIpAccessRulesQuery = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(100).optional(),
    action: z.enum(["allow", "block"]).optional(),
    status: z.enum(["active", "disabled", "expired"]).optional(),
  })
  .strict();

export type CreateIpAccessRuleDTO = z.infer<
  typeof createIpAccessRuleSchema
>;
export type UpdateIpAccessRuleDTO = z.infer<
  typeof updateIpAccessRuleSchema
>;