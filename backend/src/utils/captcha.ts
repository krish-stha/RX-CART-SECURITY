import { env } from "../config/env";
import { ApiError } from "./apiError";
 
const SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";
 
interface SiteverifyResponse {
  success: boolean;
  "error-codes"?: string[];
  challenge_ts?: string;
  hostname?: string;
}
 
/**
 * Verifies a Turnstile token with Cloudflare's Siteverify API.
 * Server-side only  the client token is never trusted on its own.
 * Throws ApiError if verification fails.
 */
export async function verifyCaptcha(
  token: string | undefined,
  remoteIp?: string
): Promise<void> {
  if (!token) {
    throw ApiError.badRequest("Please complete the CAPTCHA challenge.");
  }
 
  const body = new URLSearchParams();
  body.append("secret", env.TURNSTILE_SECRET_KEY);
  body.append("response", token);
  if (remoteIp) body.append("remoteip", remoteIp);
 
  let data: SiteverifyResponse;
  try {
    const res = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    data = (await res.json()) as SiteverifyResponse;
  } catch {
    // If Cloudflare is unreachable, fail closed (reject) rather than open.
    throw ApiError.badRequest("Could not verify CAPTCHA. Please try again.");
  }
 
  if (!data.success) {
    const codes = data["error-codes"]?.join(", ") ?? "unknown";
    // Don't leak internal detail to the user, but log it server-side.
    console.warn(`Turnstile verification failed: ${codes}`);
    throw ApiError.badRequest("CAPTCHA verification failed. Please try again.");
  }
}