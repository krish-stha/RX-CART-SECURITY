import { Response } from "express";
import { UserModel } from "../models/user.model";
import { toSafeUser } from "../services/auth.service";
import { asyncHandler } from "../utils/asyncHandler";
import { ok } from "../utils/apiResponse";
import { ApiError } from "../utils/apiError";
import { AuthRequest } from "../middlewares/auth.middleware";

const isRealImage = (buffer: Buffer, mimeType: string): boolean => {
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
    case "image/webp":
      return (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    default:
      return false;
  }
};

export class UserController {
  uploadAvatar = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.file) throw ApiError.badRequest("Attach an image in the 'file' field");
    if (!isRealImage(req.file.buffer, req.file.mimetype)) {
      throw ApiError.badRequest("File contents do not match the declared type");
    }

    const dataUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;
    const user = await UserModel.findByIdAndUpdate(
      req.user!.id,
      { avatar: dataUrl },
      { new: true }
    );
    if (!user) throw ApiError.unauthorized();

    return ok(res, { user: toSafeUser(user) }, "Profile picture updated");
  });

  removeAvatar = asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await UserModel.findByIdAndUpdate(
      req.user!.id,
      { $unset: { avatar: 1 } },
      { new: true }
    );
    if (!user) throw ApiError.unauthorized();
    return ok(res, { user: toSafeUser(user) }, "Profile picture removed");
  });
}