import { z } from "zod";

export const addToCartSchema = z
  .object({
    medicineId: z.string().regex(/^[a-f0-9]{24}$/i, "Invalid medicine id"),
    quantity: z.coerce.number().int().min(1).max(100),
  })
  .strict();

export const checkoutSchema = z
  .object({
    deliveryAddress: z.string().trim().min(5).max(500),
    contactPhone: z
      .string()
      .trim()
      .regex(/^(\+977)?[9][6-9]\d{8}$/, "Enter a valid Nepal mobile number (e.g. 9812345678)")
      .max(15),
    prescriptionId: z
      .string()
      .regex(/^[a-f0-9]{24}$/i)
      .optional(),
    paymentMethod: z.enum(["cod", "esewa", "khalti"]).default("cod"),
    selectedMedicineIds: z
      .array(z.string().regex(/^[a-f0-9]{24}$/i))
      .min(1)
      .optional(),
  })
  .strict();

export const advanceOrderSchema = z
  .object({
    status: z.enum(["PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]),
    note: z.string().trim().max(500).optional(),
    trackingNumber: z.string().trim().max(100).optional(),
  })
  .strict();

export const cancelOrderSchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

export const updatePhoneSchema = z
  .object({
    contactPhone: z
      .string()
      .trim()
      .regex(/^(\+977)?[9][6-9]\d{8}$/, "Enter a valid Nepal mobile number (e.g. 9812345678)")
      .max(15),
  })
  .strict();

export type UpdatePhoneDTO = z.infer<typeof updatePhoneSchema>;

export { listMedicinesQuery } from "./catalog.dto";

export type AddToCartDTO = z.infer<typeof addToCartSchema>;
export type CheckoutDTO = z.infer<typeof checkoutSchema>;
export type AdvanceOrderDTO = z.infer<typeof advanceOrderSchema>;
export type CancelOrderDTO = z.infer<typeof cancelOrderSchema>;