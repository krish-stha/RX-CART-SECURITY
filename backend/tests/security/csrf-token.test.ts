import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  createCsrfToken,
  verifyCsrfToken,
  csrfCookieName,
  csrfCookieOptions,
} from "../../src/utils/csrf";

describe("session-bound CSRF tokens", () => {
  it("creates a token accepted only for its access token", () => {
    const accessToken = crypto.randomBytes(48).toString("hex");
    const csrfToken = createCsrfToken(accessToken);
    expect(verifyCsrfToken(csrfToken, accessToken)).toBe(true);
  });

  it("rejects a token replayed with another session", () => {
    const firstSession = crypto.randomBytes(48).toString("hex");
    const secondSession = crypto.randomBytes(48).toString("hex");
    const csrfToken = createCsrfToken(firstSession);
    expect(verifyCsrfToken(csrfToken, secondSession)).toBe(false);
  });

  it("rejects malformed or modified tokens", () => {
    const accessToken = crypto.randomBytes(48).toString("hex");
    const csrfToken = createCsrfToken(accessToken);
    expect(verifyCsrfToken(`${csrfToken}tampered`, accessToken)).toBe(false);
    expect(verifyCsrfToken("invalid", accessToken)).toBe(false);
  });

  it("uses a dedicated cookie with defensive options", () => {
    expect(csrfCookieName).toBeTruthy();
    expect(csrfCookieOptions.sameSite).toBe("lax");
    expect(csrfCookieOptions.path).toBe("/");
  });
});