import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  createCsv,
  escapeCsvCell,
  parseCsv,
} from "../src/utils/csv";

const root = path.resolve(__dirname, "..");
const read = (relative: string) =>
  fs.readFileSync(path.join(root, relative), "utf8");

describe("Phase 4 user export/import", () => {
  it("round-trips quoted CSV values", () => {
    const csv = createCsv(
      ["name", "email"],
      [{ name: 'Doe, "Jane"', email: "jane@example.com" }]
    );

    expect(parseCsv(csv)).toEqual([
      {
        name: 'Doe, "Jane"',
        email: "jane@example.com",
      },
    ]);
  });

  it("protects spreadsheet applications from formula injection", () => {
    expect(escapeCsvCell("=SUM(1,1)")).toBe("\"'=SUM(1,1)\"");
    expect(escapeCsvCell("+cmd")).toBe("\"'+cmd\"");
  });

  it("keeps export fields free of authentication secrets", () => {
    const service = read("src/services/admin.service.ts");
    const exportBlock = service.slice(
      service.indexOf("async exportUsers"),
      service.indexOf("async importUsers")
    );

    expect(exportBlock).not.toContain("passwordHash");
    expect(exportBlock).not.toContain("backupCodes");
    expect(exportBlock).not.toContain("sessions");
    expect(exportBlock).not.toContain("secret");
  });

  it("keeps import and export endpoints admin-protected", () => {
    const routes = read("src/routes/admin.routes.ts");

    expect(routes).toContain(
      'router.use(protect, requireRole("admin"))'
    );
    expect(routes).toContain('router.get("/users/export"');
    expect(routes).toContain('"/users/import"');
    expect(routes).toContain("userCsvUpload.single");
  });

  it("prevents admin account mutation through imports", () => {
    const service = read("src/services/admin.service.ts");

    expect(service).toContain(
      'if (existing.role === "admin")'
    );
    expect(service).toContain(
      "Admin accounts cannot be modified by import"
    );
  });
});