import rateLimit from "express-rate-limit";

/** All /api/auth traffic: 30 requests / 15 min per IP. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests to authentication endpoints. Try again later.",
  },
});

/** Login specifically: 10 attempts / 15 min per IP (works alongside the
 *  per-ACCOUNT lockout in auth.service two independent layers). */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts from this IP. Try again in 15 minutes.",
  },
});