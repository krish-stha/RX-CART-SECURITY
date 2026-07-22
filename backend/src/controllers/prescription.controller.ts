import { Response } from "express";
import { PrescriptionService } from "../services/prescription.service";
import { asyncHandler } from "../utils/asyncHandler";
import { ok, created } from "../utils/apiResponse";
import { AuthRequest } from "../middlewares/auth.middleware";
import { ApiError } from "../utils/apiError";

const service = new PrescriptionService();

const metaOf = (req: AuthRequest) => ({
  ip: req.ip,
  userAgent: req.headers["user-agent"],
});

export class PrescriptionController {
  upload = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.file) throw ApiError.badRequest("Attach a file in the 'file' field");

    // Parse the comma-separated medicine IDs sent alongside the file
    const raw = req.body?.medicineIds ?? "";
    const requestedMedicineIds: string[] = raw
      ? String(raw)
          .split(",")
          .map((s: string) => s.trim())
          .filter((s: string) => /^[a-f0-9]{24}$/i.test(s))
      : [];

    const prescription = await service.upload(
      req.user!.id,
      req.file,
      metaOf(req),
      requestedMedicineIds
    );
    return created(
      res,
      { prescription },
      "Prescription uploaded. A pharmacist will review it shortly."
    );
  });

  listMine = asyncHandler(async (req: AuthRequest, res: Response) => {
    const prescriptions = await service.listMine(req.user!.id);
    return ok(res, { prescriptions });
  });

  queue = asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await service.listQueue(res.locals.query);
    return ok(res, result);
  });

  review = asyncHandler(async (req: AuthRequest, res: Response) => {
    const prescription = await service.review(
      req.user!.id,
      req.params.id,
      req.body,
      metaOf(req)
    );
    return ok(res, { prescription }, `Prescription ${prescription.status.toLowerCase()}`);
  });

  getViewLink = asyncHandler(async (req: AuthRequest, res: Response) => {
    const link = await service.createViewLink(
      req.user!.id,
      req.user!.role,
      req.params.id
    );
    return ok(res, link, "Link valid for 5 minutes");
  });

  view = asyncHandler(async (req: AuthRequest, res: Response) => {
    const token = String(req.query.token ?? "");
    const file = await service.openByToken(token, metaOf(req));
    res.setHeader("Content-Type", file.mimeType);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${file.fileName}"`
    );
    res.setHeader("Cache-Control", "no-store"); // sensitive: never cache
    return res.send(file.data);
  });
}