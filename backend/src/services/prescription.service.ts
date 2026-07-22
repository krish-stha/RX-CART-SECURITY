import fs from "fs";
import path from "path";
import crypto from "crypto";
import { Types } from "mongoose";
import { PrescriptionModel } from "../models/prescription.model";
import { MedicineModel } from "../models/medicine.model";
import { UserModel } from "../models/user.model";
import { logAudit } from "../models/audit.model";
import { ApiError } from "../utils/apiError";
import { encryptBuffer, decryptBuffer } from "../utils/crypto";
import { signDocToken, verifyDocToken } from "../utils/token";
import { RequestMeta } from "./auth.service";
import { QueueQuery, ReviewDTO } from "../dtos/prescription.dto";

const STORAGE_DIR = path.resolve(process.cwd(), "uploads", "private");
fs.mkdirSync(STORAGE_DIR, { recursive: true });

const matchesMagicBytes = (buffer: Buffer, mimeType: string): boolean => {
  if (buffer.length < 12) return false;
  switch (mimeType) {
    case "image/jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/png":
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case "application/pdf":
      return buffer.subarray(0, 4).toString("ascii") === "%PDF";
    case "image/webp":
      return (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    default:
      return false;
  }
};

export class PrescriptionService {

  async upload(
    userId: string,
    file: Express.Multer.File,
    meta: RequestMeta,
    requestedMedicineIds?: string[]
  ) {
    if (!matchesMagicBytes(file.buffer, file.mimetype)) {
      throw ApiError.badRequest("File contents do not match the declared type");
    }

    const storedName = `${crypto.randomUUID()}.enc`;
    const encrypted = encryptBuffer(file.buffer);
    await fs.promises.writeFile(path.join(STORAGE_DIR, storedName), encrypted);

    // Validate the requested medicine ids if provided
    const validatedIds: Types.ObjectId[] = [];
    if (requestedMedicineIds && requestedMedicineIds.length > 0) {
      const meds = await MedicineModel.find({
        _id: { $in: requestedMedicineIds },
        requiresPrescription: true,
        isActive: true,
      }).select("_id");
      validatedIds.push(...meds.map((m) => m._id));
    }

    const doc = await PrescriptionModel.create({
      user: new Types.ObjectId(userId),
      originalName: file.originalname.slice(0, 255),
      storedName,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      // Pre-populate authorizedMedicines with customer's selection so the
      // pharmacist sees them pre-ticked. Pharmacist can add/remove before confirming.
      authorizedMedicines: validatedIds,
    });

    logAudit({
      user: doc.user,
      action: "PRESCRIPTION_UPLOADED",
      ip: meta.ip,
      userAgent: meta.userAgent,
      detail: `Prescription ${doc._id} for ${validatedIds.length} medicine(s)`,
    });

    return this.toSafe(doc);
  }
 

  async listMine(userId: string) {
    const docs = await PrescriptionModel.find({ user: userId })
      .sort({ createdAt: -1 })
      .populate("reviewedBy", "name")
      .populate("authorizedMedicines", "name slug");
    return docs.map((d) => this.toSafe(d));
  }

  async listQueue(query: QueueQuery) {
    const filter = { status: query.status };
    const total = await PrescriptionModel.countDocuments(filter);
    const items = await PrescriptionModel.find(filter)
      .sort({ createdAt: 1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate("user", "name email")
      .populate("reviewedBy", "name")
      .populate("authorizedMedicines", "name slug");
    return {
      items: items.map((d) => this.toSafe(d, true)),
      total,
      page: query.page,
      pages: Math.ceil(total / query.limit),
    };
  }

  async review(
    pharmacistId: string,
    prescriptionId: string,
    dto: ReviewDTO,
    meta: RequestMeta
  ) {
    if (!Types.ObjectId.isValid(prescriptionId))
      throw ApiError.notFound("Prescription not found");

    const doc = await PrescriptionModel.findById(prescriptionId);
    if (!doc) throw ApiError.notFound("Prescription not found");
    if (doc.status !== "PENDING") {
      throw ApiError.conflict(
        `This prescription was already ${doc.status.toLowerCase()}`
      );
    }

    if (dto.action === "approve") {
      const ids = dto.authorizedMedicineIds ?? [];
      const validCount = await MedicineModel.countDocuments({
        _id: { $in: ids },
        requiresPrescription: true,
      });
      if (validCount !== ids.length) {
        throw ApiError.badRequest(
          "One or more selected medicines are invalid or do not require a prescription"
        );
      }
      doc.status = "APPROVED";
      doc.authorizedMedicines = ids.map((id) => new Types.ObjectId(id));

      // Auto-generate a remark listing the approved medicines so the customer
      // immediately knows what they can purchase  no separate notification needed
      const approvedMeds = await MedicineModel.find({
        _id: { $in: ids },
      }).select("name");
      const medNames = approvedMeds.map((m) => m.name).join(", ");
      if (!dto.reason) {
        // Only auto-fill if pharmacist didn't write a custom remark
        doc.rejectionReason = undefined;
      }
      // Store the medicine list in detail  surfaced on the customer's prescriptions page
      if (medNames) {
        (doc as any).approvalNote = `Approved for: ${medNames}. Add these to your cart to purchase.`;
      }
    } else {
      doc.status = "REJECTED";
      doc.rejectionReason = dto.reason;
    }

    doc.reviewedBy = new Types.ObjectId(pharmacistId);
    doc.reviewedAt = new Date();
    await doc.save();

    logAudit({
      user: doc.user,
      action:
        dto.action === "approve"
          ? "PRESCRIPTION_APPROVED"
          : "PRESCRIPTION_REJECTED",
      ip: meta.ip,
      userAgent: meta.userAgent,
      detail: `Prescription ${doc._id} by pharmacist ${pharmacistId}${
        dto.reason ? ` — ${dto.reason}` : ""
      }`,
    });

    const populated = await doc.populate("authorizedMedicines", "name slug");
    return this.toSafe(populated);
  }

  /** Called by the order service. Ensures the prescription belongs to the
   *  user, is approved, unconsumed, and authorizes EVERY required medicine. */
  async validateForMedicines(
    prescriptionId: string,
    userId: string,
    requiredMedicineIds: Types.ObjectId[]
  ) {
    if (!Types.ObjectId.isValid(prescriptionId))
      throw ApiError.badRequest("Invalid prescription");

    const rx = await PrescriptionModel.findOne({
      _id: prescriptionId,
      user: userId,
      status: "APPROVED",
    });
    if (!rx)
      throw ApiError.badRequest(
        "Prescription not found, not approved, or does not belong to you."
      );

    const authorized = new Set(
      rx.authorizedMedicines.map((m) => m.toString())
    );

    const alreadyPurchased = new Set(
      rx.purchasedMedicines.map((m) => m.toString())
    );

    // Each required medicine must be authorized
    const notAuthorized = requiredMedicineIds.filter(
      (id) => !authorized.has(id.toString())
    );
    if (notAuthorized.length > 0) {
      throw ApiError.badRequest(
        "Your prescription does not authorize every prescription medicine in your cart."
      );
    }

    // Each required medicine must not have been purchased already via this prescription
    const alreadyBought = requiredMedicineIds.filter((id) =>
      alreadyPurchased.has(id.toString())
    );
    if (alreadyBought.length > 0) {
      throw ApiError.badRequest(
        "One or more medicines have already been purchased using this prescription. Use a new prescription for a repeat course."
      );
    }

    return rx;
  }

  async createViewLink(
    requesterId: string,
    requesterRole: string,
    prescriptionId: string
  ) {
    if (!Types.ObjectId.isValid(prescriptionId))
      throw ApiError.notFound("Prescription not found");

    let doc;
    if (requesterRole === "pharmacist") {
      doc = await PrescriptionModel.findById(prescriptionId);
    } else if (requesterRole === "customer") {
      doc = await PrescriptionModel.findOne({
        _id: prescriptionId,
        user: requesterId,
      });
    } else {
      throw ApiError.forbidden("Administrators cannot access medical documents");
    }

    if (!doc) throw ApiError.notFound("Prescription not found");

    const token = signDocToken(doc._id.toString(), requesterId);
    return { url: `/api/prescriptions/view?token=${token}`, expiresInSeconds: 300 };
  }

  async openByToken(token: string, meta: RequestMeta) {
    let payload;
    try {
      payload = verifyDocToken(token);
    } catch {
      throw ApiError.unauthorized("This link is invalid or has expired");
    }

    const doc = await PrescriptionModel.findById(payload.docId);
    if (!doc) throw ApiError.notFound("Prescription not found");

    const filePath = path.join(STORAGE_DIR, doc.storedName);
    let encrypted: Buffer;
    try {
      encrypted = await fs.promises.readFile(filePath);
    } catch {
      throw ApiError.notFound("Document file is missing");
    }

    const viewer = await UserModel.findById(payload.viewerId).select("email");
    logAudit({
      user: doc.user,
      email: viewer?.email,
      action: "DOCUMENT_VIEWED",
      ip: meta.ip,
      userAgent: meta.userAgent,
      detail: `Prescription ${doc._id} viewed by ${payload.viewerId}`,
    });

    return {
      data: decryptBuffer(encrypted),
      mimeType: doc.mimeType,
      fileName: doc.originalName.replace(/[^a-zA-Z0-9._-]/g, "_"),
    };
  }

  private toSafe(doc: any, includeUser = false) {
    const authorizedIds = new Set(
      (doc.authorizedMedicines ?? []).map((m: any) =>
        typeof m === "object" && m._id ? m._id.toString() : m.toString()
      )
    );
    const purchasedIds = new Set(
      (doc.purchasedMedicines ?? []).map((m: any) =>
        typeof m === "object" && m._id ? m._id.toString() : m.toString()
      )
    );

    const fullyConsumed =
      authorizedIds.size > 0 &&
      [...authorizedIds].every((id) => purchasedIds.has(id));

    return {
      id: doc._id.toString(),
      ...(includeUser && doc.user?.email
        ? { customer: { name: doc.user.name, email: doc.user.email } }
        : {}),
      originalName: doc.originalName,
      mimeType: doc.mimeType,
      sizeBytes: doc.sizeBytes,
      status: doc.status,
      authorizedMedicines: Array.isArray(doc.authorizedMedicines)
        ? doc.authorizedMedicines.map((m: any) =>
            typeof m === "object" && m.name
              ? { id: m._id.toString(), name: m.name, slug: m.slug }
              : { id: m.toString() }
          )
        : [],
      reviewedBy: doc.reviewedBy?.name,
      reviewedAt: doc.reviewedAt,
      rejectionReason: doc.rejectionReason,
      consumed: fullyConsumed,
      createdAt: doc.createdAt,
    };
  }
}