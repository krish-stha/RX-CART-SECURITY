import multer from "multer";
import { ApiError } from "../utils/apiError";

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_AVATAR_SIZE = 300 * 1024;
const MAX_USER_IMPORT_SIZE = 512 * 1024;

export const prescriptionUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    if ((ALLOWED_MIME_TYPES as readonly string[]).includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, "Only JPEG, PNG, WEBP images or PDF files are allowed"));
    }
  },
});

export const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AVATAR_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    if ((IMAGE_MIME_TYPES as readonly string[]).includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, "Avatar must be a JPEG, PNG or WEBP image"));
    }
  },
});

export const userCsvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_USER_IMPORT_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    const lowerName = file.originalname.toLowerCase();
    const acceptedMimeTypes = new Set([
      "text/csv",
      "application/csv",
      "application/vnd.ms-excel",
      "text/plain",
    ]);

    if (lowerName.endsWith(".csv") && acceptedMimeTypes.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, "User import must be a CSV file"));
    }
  },
});