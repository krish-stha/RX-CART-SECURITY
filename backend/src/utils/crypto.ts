import crypto from "crypto";
import { env } from "../config/env";

const KEY = Buffer.from(env.FILE_ENCRYPTION_KEY, "hex"); // 32 bytes
const IV_LENGTH = 12;  // GCM standard nonce
const TAG_LENGTH = 16; // GCM auth tag

/* ---------- Strings (MFA secrets etc.) ---------- */

/** Encrypts a UTF-8 string → "iv.authTag.ciphertext" (all hex). */
export const encrypt = (plain: string): string => {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-gcm", KEY, iv);
  const encrypted = Buffer.concat([
    cipher.update(plain, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}.${tag.toString("hex")}.${encrypted.toString("hex")}`;
};

/** Reverses encrypt(). Throws if the payload was tampered with. */
export const decrypt = (payload: string): string => {
  const [ivHex, tagHex, dataHex] = payload.split(".");
  if (!ivHex || !tagHex || !dataHex) throw new Error("Malformed ciphertext");

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    KEY,
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]).toString("utf8");
};

/* ---------- Buffers (prescription files) ---------- */

/** Encrypts a file buffer → [12-byte IV][16-byte tag][ciphertext]. */
export const encryptBuffer = (data: Buffer): Buffer => {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-gcm", KEY, iv);
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]);
};

/** Reverses encryptBuffer(). Throws on tampering. */
export const decryptBuffer = (payload: Buffer): Buffer => {
  if (payload.length < IV_LENGTH + TAG_LENGTH + 1) {
    throw new Error("Malformed encrypted file");
  }
  const iv = payload.subarray(0, IV_LENGTH);
  const tag = payload.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
  const data = payload.subarray(IV_LENGTH + TAG_LENGTH);

  const decipher = crypto.createDecipheriv("aes-256-gcm", KEY, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]);
};

/** SHA-256 hex digest  used for backup codes (hashed, never plaintext). */
export const sha256 = (value: string): string =>
  crypto.createHash("sha256").update(value).digest("hex");