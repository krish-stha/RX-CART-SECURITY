import { Request, Response, NextFunction } from "express";
import { ZodType } from "zod";
import { ApiError } from "../utils/apiError";

/** Validates req.body against a Zod schema. Rejects , never silently fixes. */
export const validate =
  (schema: ZodType) => (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const first = result.error.issues[0];
      return next(ApiError.badRequest(first?.message ?? "Invalid input"));
    }
    req.body = result.data;
    next();
  };

/** Validates req.query; parsed values are stored on res.locals.query. */
export const validateQuery =
  (schema: ZodType) => (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const first = result.error.issues[0];
      return next(ApiError.badRequest(first?.message ?? "Invalid query"));
    }
    res.locals.query = result.data;
    next();
  };