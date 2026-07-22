import crypto from "crypto";
import {
  TOTP,
  NobleCryptoPlugin,
  ScureBase32Plugin,
  generateURI,
} from "otplib";
import QRCode from "qrcode";
import { UserModel } from "../models/user.model";
import { logAudit } from "../models/audit.model";
import { ApiError } from "../utils/apiError";
import { encrypt, decrypt, sha256 } from "../utils/crypto";
import { RequestMeta } from "./auth.service";

/** otplib v13: TOTP instance with audited crypto (@noble) + base32 plugins. */
const totp = new TOTP({
  crypto: new NobleCryptoPlugin(),
  base32: new ScureBase32Plugin(),
});

/** Accept codes up to 30s old/new (phone clock drift) , standard 2FA tolerance. */
const EPOCH_TOLERANCE = 30;

const verifyTotpCode = async (
  code: string,
  secret: string
): Promise<boolean> => {
  try {
    const result = await totp.verify(code, {
      secret,
      epochTolerance: EPOCH_TOLERANCE,
    });
    return result.valid;
  } catch {
    return false;
  }
};

const BACKUP_CODE_COUNT = 8;

export class MfaService {
  /** Phase 1: generate a secret, store it ENCRYPTED, return QR + manual key.
   *  MFA is NOT active yet , the user must prove their app works first. */
  async setup(userId: string) {
    const user = await UserModel.findById(userId).select("+mfa.secret");
    if (!user) throw ApiError.unauthorized();
    if (user.mfa.enabled)
      throw ApiError.conflict("MFA is already enabled on this account");

    const secret = totp.generateSecret(); // base32
    user.mfa.secret = encrypt(secret);
    await user.save();

    const otpauthUrl = generateURI({
      issuer: "RxCart",
      label: user.email,
      secret,
    });
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl);

    return {
      qrCodeDataUrl,          // frontend renders this as <img src=...>
      manualEntryKey: secret, // for "enter key manually" in the authenticator app
    };
  }

  /** Phase 2: user submits their first code , if valid, MFA activates and
   *  backup codes are generated. Plaintext codes are returned EXACTLY ONCE. */
  async verifySetup(userId: string, code: string, meta: RequestMeta) {
    const user = await UserModel.findById(userId).select(
      "+mfa.secret +mfa.backupCodes"
    );
    if (!user) throw ApiError.unauthorized();
    if (user.mfa.enabled)
      throw ApiError.conflict("MFA is already enabled on this account");
    if (!user.mfa.secret) throw ApiError.badRequest("Start MFA setup first");

    const secret = decrypt(user.mfa.secret);
    const valid = await verifyTotpCode(code, secret);
    if (!valid) {
      logAudit({
        user: user._id,
        email: user.email,
        action: "MFA_FAIL",
        ip: meta.ip,
        userAgent: meta.userAgent,
        detail: "Setup verification failed",
      });
      throw ApiError.badRequest("Invalid code. Check your authenticator app.");
    }

    const backupCodes = Array.from({ length: BACKUP_CODE_COUNT }, () =>
      crypto.randomBytes(5).toString("hex") // 10 hex chars each
    );

    user.mfa.enabled = true;
    user.mfa.backupCodes = backupCodes.map(sha256); // hashed at rest
    await user.save();

    logAudit({
      user: user._id,
      email: user.email,
      action: "MFA_ENABLED",
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return { backupCodes }; // shown once ,user must save them now
  }

  /** Disabling requires password AND a live TOTP code (defense in depth:
   *  a hijacked session alone can't strip MFA off the account). */
  async disable(
    userId: string,
    password: string,
    code: string,
    meta: RequestMeta
  ): Promise<void> {
    const user = await UserModel.findById(userId).select(
      "+passwordHash +mfa.secret +mfa.backupCodes"
    );
    if (!user) throw ApiError.unauthorized();
    if (!user.mfa.enabled || !user.mfa.secret)
      throw ApiError.badRequest("MFA is not enabled on this account");

    const passwordOk = await user.verifyPassword(password);
    const secret = decrypt(user.mfa.secret);
    const codeOk = await verifyTotpCode(code, secret);

    if (!passwordOk || !codeOk) {
      logAudit({
        user: user._id,
        email: user.email,
        action: "MFA_FAIL",
        ip: meta.ip,
        userAgent: meta.userAgent,
        detail: "Disable attempt failed",
      });
      throw ApiError.unauthorized("Invalid password or code");
    }

    user.mfa.enabled = false;
    user.mfa.secret = undefined;
    user.mfa.backupCodes = [];
    await user.save();

    logAudit({
      user: user._id,
      email: user.email,
      action: "MFA_DISABLED",
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
  }
}

/** Shared verifier used by the login flow (TOTP or single-use backup code).
 *  Mutates user.mfa.backupCodes when a backup code is consumed , caller saves. */
export const verifyMfaCode = async (
  user: {
    mfa: { secret?: string; backupCodes: string[] };
  },
  code: string
): Promise<{ valid: boolean; usedBackupCode: boolean }> => {
  // 6 digits → TOTP
  if (/^\d{6}$/.test(code)) {
    if (!user.mfa.secret) return { valid: false, usedBackupCode: false };
    const secret = decrypt(user.mfa.secret);
    const valid = await verifyTotpCode(code, secret);
    return { valid, usedBackupCode: false };
  }

  // 10 hex chars → backup code (single use)
  const hashed = sha256(code.toLowerCase());
  const index = user.mfa.backupCodes.indexOf(hashed);
  if (index === -1) return { valid: false, usedBackupCode: false };

  user.mfa.backupCodes.splice(index, 1); // burn it
  return { valid: true, usedBackupCode: true };
};