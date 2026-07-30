import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import mongoSanitize from "express-mongo-sanitize";
import multer from "multer";
import { env, isProd } from "./config/env";
import { notFound, errorHandler } from "./middlewares/error.middleware";
import { ApiError } from "./utils/apiError";
import authRoutes from "./routes/auth.routes";
import mfaRoutes from "./routes/mfa.routes";
import catalogRoutes from "./routes/catalog.routes";
import adminRoutes from "./routes/admin.routes";
import prescriptionRoutes from "./routes/prescription.routes";
import cartRoutes from "./routes/cart.routes";
import orderRoutes from "./routes/order.routes";
import userRoutes from "./routes/user.routes";
import settingsRoutes from "./routes/settings.routes";
import paymentRoutes from "./routes/payment.routes";
import contactRoutes from "./routes/contact.routes";
import auditRoutes from "./routes/audit.routes";
import pageRoutes from "./routes/page.routes";
import { csrfProtection } from "./middlewares/csrf.middleware";
import { ipAccessControl } from "./middlewares/ipAccess.middleware";

const app = express();

app.disable("x-powered-by");

if (isProd) {
  /*
   * Render, Vercel and similar platforms forward the original client IP.
   * Trust exactly one reverse proxy so rate limiting and audit IPs remain useful.
   */
  app.set("trust proxy", 1);
}

app.use(
  helmet({
    /*
     * The API serves JSON rather than browser documents.
     * CSP is applied by the Next.js frontend where it can protect rendered pages.
     */
    contentSecurityPolicy: false,

    crossOriginEmbedderPolicy: false,

    crossOriginOpenerPolicy: {
      policy: "same-origin-allow-popups",
    },

    /*
     * The frontend and API use different origins in development and may also be
     * deployed separately. CORS and CSRF still enforce the trusted frontend.
     */
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },

    frameguard: {
      action: "deny",
    },

    referrerPolicy: {
      policy: "no-referrer",
    },

    hsts: isProd
      ? {
          maxAge: 31_536_000,
          includeSubDomains: true,
          preload: false,
        }
      : false,

    noSniff: true,
  })
);

app.use((_req, res, next) => {
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(self)"
  );

  res.setHeader(
    "X-Permitted-Cross-Domain-Policies",
    "none"
  );

  next();
});

const corsOrigin: cors.CorsOptions["origin"] = (requestOrigin, callback) => {
  /*
   * Requests without an Origin header include same-origin server traffic,
   * health checks and non-browser clients. Browser cross-origin requests
   * must exactly match the configured frontend origin.
   */
  if (!requestOrigin || requestOrigin === env.CLIENT_URL) {
    return callback(null, true);
  }

  return callback(null, false);
};

app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
    methods: [
      "GET",
      "HEAD",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-CSRF-Token",
    ],
    exposedHeaders: [
      "RateLimit-Limit",
      "RateLimit-Remaining",
      "RateLimit-Reset",
      "Retry-After",
    ],
    optionsSuccessStatus: 204,
    maxAge: 600,
  })
);
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many requests, slow down." },
  })
);


app.use(ipAccessControl);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(cookieParser());
app.use(mongoSanitize());
app.use(csrfProtection);

app.get("/api/health", (_req, res) => {
  res.json({ success: true, message: "RxCart API is running", data: null });
});


app.use("/api/contact", contactRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/mfa", mfaRoutes);
app.use("/api", catalogRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/pages", pageRoutes);
app.use("/api/prescriptions", prescriptionRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/users", userRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/audit", auditRoutes);

app.use(
  (
    err: unknown,
    _req: express.Request,
    _res: express.Response,
    next: express.NextFunction
  ) => {
    if (err instanceof multer.MulterError) {
      const msg =
        err.code === "LIMIT_FILE_SIZE"
          ? "File too large"
          : `Upload error: ${err.code}`;
      return next(new ApiError(400, msg));
    }
    next(err);
  }
);

app.use(notFound);
app.use(errorHandler);

export default app;


