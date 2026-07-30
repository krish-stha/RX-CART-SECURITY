import { Response } from "express";

import {
  getSettings,
} from "../models/settings.model";

import {
  asyncHandler,
} from "../utils/asyncHandler";

import {
  ok,
} from "../utils/apiResponse";

import {
  ApiError,
} from "../utils/apiError";

import {
  type AuthRequest,
} from "../middlewares/auth.middleware";

const isImage = (
  buffer: Buffer,
  mimeType: string
): boolean => {
  if (buffer.length < 12) {
    return false;
  }

  if (mimeType === "image/jpeg") {
    return (
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }

  if (mimeType === "image/webp") {
    return (
      buffer
        .subarray(0, 4)
        .toString("ascii") === "RIFF" &&
      buffer
        .subarray(8, 12)
        .toString("ascii") === "WEBP"
    );
  }

  return false;
};

export class SettingsController {
  getPublic = asyncHandler(
    async (
      _req: AuthRequest,
      res: Response
    ) => {
      const settings =
        await getSettings();

      return ok(res, {
        settings: {
          companyName:
            settings.companyName,

          tagline:
            settings.tagline,

          logo:
            settings.logo,

          supportEmail:
            settings.supportEmail,

          supportPhone:
            settings.supportPhone,

          address:
            settings.address,

          payments:
            settings.payments,
        },
      });
    }
  );

  update = asyncHandler(
    async (
      req: AuthRequest,
      res: Response
    ) => {
      const settings =
        await getSettings();

      Object.assign(
        settings,
        req.body
      );

      await settings.save();

      return ok(
        res,
        {
          settings,
        },
        "Settings updated"
      );
    }
  );

  uploadLogo = asyncHandler(
    async (
      req: AuthRequest,
      res: Response
    ) => {
      if (!req.file) {
        throw ApiError.badRequest(
          "Attach an image in 'file'"
        );
      }

      if (
        !isImage(
          req.file.buffer,
          req.file.mimetype
        )
      ) {
        throw ApiError.badRequest(
          "File contents do not match the declared type"
        );
      }

      const dataUrl =
        `data:${req.file.mimetype};base64,` +
        req.file.buffer.toString(
          "base64"
        );

      const settings =
        await getSettings();

      settings.logo = dataUrl;

      await settings.save();

      return ok(
        res,
        {
          settings,
        },
        "Logo updated"
      );
    }
  );
}