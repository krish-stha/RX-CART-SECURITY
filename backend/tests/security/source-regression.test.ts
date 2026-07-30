import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "../..");
const read = (relative: string) => fs.readFileSync(path.join(root, relative), "utf8");

describe("security control regression guards", () => {
  it("keeps password hashing based on Argon2", () => {
    const source = read("src/models/user.model.ts");
    expect(source).toMatch(/argon2/i);
    expect(source).toMatch(/argon2id/i);
  });

  it("keeps access and refresh secrets separately configured", () => {
    const source = read("src/config/env.ts");
    expect(source).toContain("JWT_ACCESS_SECRET");
    expect(source).toContain("JWT_REFRESH_SECRET");
    expect(source).toContain("min(32");
  });

  it("keeps global CSRF protection mounted before API routes", () => {
    const source = read("src/app.ts");
    const middlewareIndex = source.indexOf("app.use(csrfProtection)");
    const routeIndex = source.indexOf('app.use("/api/auth"');
    expect(middlewareIndex).toBeGreaterThan(-1);
    expect(routeIndex).toBeGreaterThan(middlewareIndex);
  });

  it("keeps server fingerprint disclosure disabled", () => {
    const source = read("src/app.ts");
    expect(source).toContain('app.disable("x-powered-by")');
  });

  it("keeps production proxy trust constrained", () => {
    const source = read("src/app.ts");
    expect(source).toContain('app.set("trust proxy", 1)');
  });

  it("keeps user export free of authentication secrets", () => {
    const source = read("src/services/admin.service.ts");
    const exportBlock = source.slice(
      source.indexOf("async exportUsers"),
      source.indexOf("async importUsers")
    );
    expect(exportBlock).not.toContain("passwordHash");
    expect(exportBlock).not.toContain("backupCodes");
    expect(exportBlock).not.toContain("sessions");
    expect(exportBlock).not.toContain("secret");
  });
  it("keeps IP access middleware mounted before API routes", () => {
    const source = read("src/app.ts");
    const middlewareIndex = source.indexOf("app.use(ipAccessControl)");
    const routeIndex = source.indexOf('app.use("/api/auth"');
    expect(middlewareIndex).toBeGreaterThan(-1);
    expect(routeIndex).toBeGreaterThan(middlewareIndex);
  });
});
describe("Phase 6 security alerts regression", () => {
  it("keeps security alerts connected to the protected admin surface", () => {
    const routes = read("src/routes/admin.routes.ts");
    const audit = read("src/models/audit.model.ts");

    expect(routes).toContain('"/security-alerts"');
    expect(routes).toContain('"/security-alerts/:id/read"');
    expect(routes).toContain('"/security-alerts/:id/dismiss"');
    expect(audit).toContain("createSecurityAlertFromAudit");
  });
});
