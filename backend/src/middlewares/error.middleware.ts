import { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/apiError";
import { isProd } from "../config/env";

/** 404 for unknown routes */
export const notFound = (req: Request, _res: Response, next: NextFunction) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

/** Central error handler the ONLY place errors are turned into responses. */
export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  // Known, safe-to-show errors
  if (err instanceof ApiError && err.isOperational) {
    return res
      .status(err.statusCode)
      .json({ success: false, message: err.message });
  }

  // Mongoose duplicate key (e.g. email already registered)
  if (
    typeof err === "object" &&
    err !== null &&
    (err as { code?: number }).code === 11000
  ) {
    return res
      .status(409)
      .json({ success: false, message: "Duplicate value for a unique field" });
  }

  // Everything else: log fully on the server, say little to the client
  console.error("💥 Unexpected error:", err);
  return res.status(500).json({
    success: false,
    message: isProd
      ? "Internal server error"
      : err instanceof Error
      ? err.message
      : "Internal server error",
  });
};