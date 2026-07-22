import { z } from "zod";

export const listMedicinesQuery = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
    search: z.string().trim().max(100).optional(),
    category: z.string().trim().max(100).optional(), // category slug
    rx: z.enum(["true", "false"]).optional(), // filter by prescription requirement
  })
  .strict();

export const createMedicineSchema = z
  .object({
    name: z.string().trim().min(2).max(150),
    genericName: z.string().trim().min(2).max(150),
    description: z.string().trim().max(2000).default(""),
    categoryId: z.string().regex(/^[a-f0-9]{24}$/i, "Invalid category id"),
    price: z.coerce.number().positive().max(10_000_000),
    stock: z.coerce.number().int().min(0).default(0),
    requiresPrescription: z.coerce.boolean().default(false),
    maxQtyPerOrder: z.coerce.number().int().min(1).max(100).default(10),
    maxQtyPer30Days: z.coerce.number().int().min(1).max(1000).optional(),
    dosageForm: z.enum([
      "tablet",
      "capsule",
      "syrup",
      "injection",
      "inhaler",
      "cream",
      "drops",
      "other",
    ]),
    strength: z.string().trim().max(50).optional(),
    imageUrl: z.string().url().max(500).optional(),
  })
  .strict();

export const updateMedicineSchema = createMedicineSchema.partial().strict();

export const categorySchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(500).optional(),
  })
  .strict();

export const changeRoleSchema = z
  .object({
    // Admin can grant ONLY these two roles. "admin" is deliberately absent 
    // admin accounts are created via seed/ops, never through the API.
    role: z.enum(["customer", "pharmacist"]),
  })
  .strict();

export type ListMedicinesQuery = z.infer<typeof listMedicinesQuery>;
export type CreateMedicineDTO = z.infer<typeof createMedicineSchema>;
export type UpdateMedicineDTO = z.infer<typeof updateMedicineSchema>;
export type CategoryDTO = z.infer<typeof categorySchema>;