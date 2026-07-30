import {
  describe,
  expect,
  it,
} from "vitest";
import {
  readFileSync,
  existsSync,
} from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "..");

const read = (relative: string) =>
  readFileSync(
    resolve(root, relative),
    "utf8"
  );

describe(
  "Phase 6 security alerts source",
  () => {
    it("creates a dedicated alert model", () => {
      const path =
        "src/models/securityAlert.model.ts";
      expect(
        existsSync(resolve(root, path))
      ).toBe(true);

      const source = read(path);
      expect(source).toContain(
        'model<ISecurityAlert>('
      );
      expect(source).toContain(
        '"SecurityAlert"'
      );
      expect(source).toContain(
        "occurrenceCount"
      );
    });

    it("maps security audit actions into alerts", () => {
      const source = read(
        "src/services/securityAlert.service.ts"
      );

      for (const action of [
        "LOGIN_FAIL",
        "ACCOUNT_LOCKED",
        "MFA_FAIL",
        "TOKEN_REUSE_DETECTED",
        "PASSWORD_REUSE_BLOCKED",
        "PASSWORD_EXPIRED",
        "IP_ACCESS_BLOCKED",
      ]) {
        expect(source).toContain(action);
      }
    });

    it("deduplicates repeated events", () => {
      const source = read(
        "src/services/securityAlert.service.ts"
      );

      expect(source).toContain(
        "createFingerprint"
      );
      expect(source).toContain(
        "occurrenceCount += 1"
      );
      expect(source).toContain(
        "15 * 60 * 1000"
      );
    });

    it("connects alert generation to audit logging", () => {
      const source = read(
        "src/models/audit.model.ts"
      );

      expect(source).toContain(
        "createSecurityAlertFromAudit"
      );
      expect(source).toMatch(
        /AuditModel\.create\(entry\)[\s\S]*createSecurityAlertFromAudit\(entry\)/
      );
    });

    it("protects alert routes with the admin router guard", () => {
      const source = read(
        "src/routes/admin.routes.ts"
      );

      expect(source).toContain(
        'router.use(protect, requireRole("admin"))'
      );
      expect(source).toMatch(
        /router\.get\(\s*"\/security-alerts"/
      );
      expect(source).toMatch(
        /router\.patch\(\s*"\/security-alerts\/:id\/read"/
      );
      expect(source).toMatch(
        /router\.patch\(\s*"\/security-alerts\/:id\/dismiss"/
      );
    });

    it("validates alert filters", () => {
      const source = read(
        "src/dtos/securityAlert.dto.ts"
      );

      expect(source).toContain(
        "listSecurityAlertsQuery"
      );
      expect(source).toContain(
        '"critical"'
      );
      expect(source).toContain(
        '"dismissed"'
      );
    });

    it("adds the admin page and navigation", () => {
      expect(
        existsSync(
          resolve(
            root,
            "../frontend/app/admin/security-alerts/page.tsx"
          )
        )
      ).toBe(true);

      const layout = read(
        "../frontend/app/admin/layout.tsx"
      );
      expect(layout).toContain(
        "/admin/security-alerts"
      );
    });
  }
);