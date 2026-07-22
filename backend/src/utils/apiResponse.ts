import { Response } from "express";

export const ok = (res: Response, data: unknown, message = "Success") =>
  res.status(200).json({ success: true, message, data });

export const created = (res: Response, data: unknown, message = "Created") =>
  res.status(201).json({ success: true, message, data });

export const noContent = (res: Response) => res.status(204).send();