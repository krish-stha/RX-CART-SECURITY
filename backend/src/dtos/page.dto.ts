import { z } from "zod";

export const updatePageSchema = z
  .object({
    data: z.record(z.string(), z.any()),
  })
  .strict();

export type UpdatePageDTO = z.infer<typeof updatePageSchema>;