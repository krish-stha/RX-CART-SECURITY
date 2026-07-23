import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import mongoSanitize from "express-mongo-sanitize";
import multer from "multer";
import { env } from "./config/env";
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

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many requests, slow down." },
  })
);


app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(cookieParser());
app.use(mongoSanitize());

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