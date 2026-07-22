import { Router } from "express";
import { z } from "zod";
import crypto from "crypto";
import { ContactModel } from "../models/contact.model";
import { UserModel } from "../models/user.model";
import { protect, requireRole } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { asyncHandler } from "../utils/asyncHandler";
import { ok, created } from "../utils/apiResponse";
import { AuthRequest } from "../middlewares/auth.middleware";

const router = Router();

const generateReferenceCode = (): string => {
  const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `RXC-MSG-${suffix}`;
};

const submitSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(2).max(200),
  message: z.string().trim().min(10).max(5000),
});

const updateSchema = z.object({
  status: z.enum(["unread", "read", "replied"]).optional(),
  adminNote: z.string().trim().max(1000).optional(),
});

const replySchema = z.object({
  reply: z.string().trim().min(5).max(2000),
});

// ── Public: submit a message ──────────────────────────────────────────────────
router.post(
  "/",
  validate(submitSchema),
  asyncHandler(async (req, res) => {
    const { name, email, subject, message } = req.body;
    const referenceCode = generateReferenceCode();
    const contact = await ContactModel.create({
      name,
      email,
      subject,
      message,
      referenceCode,
    });
    return created(
      res,
      { contact, referenceCode },
      "Message sent. Save your reference code to check for replies."
    );
  })
);

// ── Public: look up by reference code (guest-friendly) ───────────────────────
router.get(
  "/ref/:code",
  asyncHandler(async (req, res) => {
    const contact = await ContactModel.findOne({
      referenceCode: req.params.code.toUpperCase(),
    }).select(
      "name subject message status adminReply repliedAt createdAt referenceCode"
    );
    if (!contact) {
      return ok(res, { message: null }, "No message found with that reference code.");
    }
    return ok(res, { message: contact });
  })
);

// ── Protected: view own messages (logged-in users) ────────────────────────────
// Fetches email from the database using the JWT id , never trusts client input.
router.get(
  "/my",
  protect,
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await UserModel.findById(req.user!.id).select("email");
    if (!user) return ok(res, { messages: [] });

    const messages = await ContactModel.find({
      email: user.email.toLowerCase().trim(),
    })
      .sort({ createdAt: -1 })
      .select(
        "name subject message status adminReply repliedAt createdAt referenceCode"
      );

    return ok(res, { messages });
  })
);

// ── Admin: list all messages ──────────────────────────────────────────────────
router.get(
  "/",
  protect,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const status = req.query.status as string | undefined;
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    const total = await ContactModel.countDocuments(filter);
    const items = await ContactModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    const unreadCount = await ContactModel.countDocuments({ status: "unread" });
    return ok(res, {
      items,
      total,
      page,
      pages: Math.ceil(total / limit),
      unreadCount,
    });
  })
);

// ── Admin: send a reply ───────────────────────────────────────────────────────
router.post(
  "/:id/reply",
  protect,
  requireRole("admin"),
  validate(replySchema),
  asyncHandler(async (req, res) => {
    const contact = await ContactModel.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          adminReply: req.body.reply,
          status: "replied",
          repliedAt: new Date(),
        },
      },
      { new: true }
    );
    if (!contact) return ok(res, null, "Message not found");
    return ok(res, { contact }, "Reply sent");
  })
);

// ── Admin: update status / note ───────────────────────────────────────────────
router.patch(
  "/:id",
  protect,
  requireRole("admin"),
  validate(updateSchema),
  asyncHandler(async (req, res) => {
    const contact = await ContactModel.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    if (!contact) return ok(res, null, "Message not found");
    return ok(res, { contact }, "Updated");
  })
);

// ── Admin: delete ─────────────────────────────────────────────────────────────
router.delete(
  "/:id",
  protect,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    await ContactModel.findByIdAndDelete(req.params.id);
    return ok(res, null, "Deleted");
  })
);

export default router;