import { Response } from "express";
import { SettingsModel, getSettings } from "../models/settings.model";
import { PageModel, getPage } from "../models/page.model";
import { asyncHandler } from "../utils/asyncHandler";
import { ok } from "../utils/apiResponse";
import { ApiError } from "../utils/apiError";
import { AuthRequest } from "../middlewares/auth.middleware";

const isImage = (buffer: Buffer, mimeType: string): boolean => {
  if (buffer.length < 12) return false;
  if (mimeType === "image/jpeg")
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimeType === "image/png")
    return (
      buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47
    );
  if (mimeType === "image/webp")
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  return false;
};

export class SettingsController {
  getPublic = asyncHandler(async (_req: AuthRequest, res: Response) => {
    const s = await getSettings();
    return ok(res, {
      settings: {
        companyName: s.companyName,
        tagline: s.tagline,
        logo: s.logo,
        supportEmail: s.supportEmail,
        supportPhone: s.supportPhone,
        address: s.address,
        payments: s.payments,
      },
    });
  });

  update = asyncHandler(async (req: AuthRequest, res: Response) => {
    const s = await getSettings();
    Object.assign(s, req.body);
    await s.save();
    return ok(res, { settings: s }, "Settings updated");
  });

  uploadLogo = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.file) throw ApiError.badRequest("Attach an image in 'file'");
    if (!isImage(req.file.buffer, req.file.mimetype))
      throw ApiError.badRequest("File contents do not match the declared type");
    const dataUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;
    const s = await getSettings();
    s.logo = dataUrl;
    await s.save();
    return ok(res, { settings: s }, "Logo updated");
  });

  getPageContent = asyncHandler(async (req: AuthRequest, res: Response) => {
    const page = await getPage(req.params.slug);
    if (!page) throw ApiError.notFound("Page not found");
    return ok(res, { page });
  });

  updatePage = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { slug } = req.params;
    const page = await PageModel.findOneAndUpdate(
      { slug },
      { title: req.body.title, body: req.body.body, slug },
      { new: true, upsert: true }
    );
    return ok(res, { page }, "Page updated");
  });
}