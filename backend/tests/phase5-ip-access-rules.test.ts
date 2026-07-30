import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  networkContainsIp,
  normalizeIp,
  parseNetwork,
} from "../src/utils/ip";

const root = path.resolve(__dirname, "..");
const read = (relative: string) =>
  fs.readFileSync(path.join(root, relative), "utf8");

describe("Phase 5 IP access rules", () => {
  it("validates and matches IPv4 CIDR ranges", () => {
    expect(parseNetwork("192.168.1.0/24").family).toBe(4);
    expect(networkContainsIp("192.168.1.0/24", "192.168.1.44")).toBe(true);
    expect(networkContainsIp("192.168.1.0/24", "192.168.2.1")).toBe(false);
  });

  it("validates and matches IPv6 CIDR ranges", () => {
    expect(parseNetwork("2001:db8::/32").family).toBe(6);
    expect(networkContainsIp("2001:db8::/32", "2001:db8::1234")).toBe(true);
    expect(networkContainsIp("2001:db8::/32", "2001:db9::1")).toBe(false);
  });

  it("normalizes IPv4-mapped IPv6 addresses", () => {
    expect(normalizeIp("::ffff:127.0.0.1")).toBe("127.0.0.1");
  });

  it("rejects malformed IP and CIDR input", () => {
    expect(() => parseNetwork("999.1.1.1")).toThrow();
    expect(() => parseNetwork("10.0.0.0/40")).toThrow();
  });

  it("mounts IP access control before API routes", () => {
    const source = read("src/app.ts");
    const middleware = source.indexOf("app.use(ipAccessControl)");
    const routes = source.indexOf('app.use("/api/auth"');
    expect(middleware).toBeGreaterThan(-1);
    expect(routes).toBeGreaterThan(middleware);
  });

  it("protects rule administration with the existing admin router guard", () => {
    const source = read("src/routes/admin.routes.ts");
    expect(source).toContain('router.use(protect, requireRole("admin"))');
    expect(source).toMatch(/router\.get\(\s*"\/ip-access-rules"/);
    expect(source).toMatch(/router\.post\(\s*"\/ip-access-rules"/);
    expect(source).toMatch(/router\.patch\(\s*"\/ip-access-rules\/:id"/);
    expect(source).toMatch(/router\.delete\(\s*"\/ip-access-rules\/:id"/);
  });

  it("keeps blocked-access and rule changes in the audit vocabulary", () => {
    const source = read("src/models/audit.model.ts");
    expect(source).toContain('"IP_ACCESS_BLOCKED"');
    expect(source).toContain('"IP_RULE_CREATED"');
    expect(source).toContain('"IP_RULE_UPDATED"');
    expect(source).toContain('"IP_RULE_DELETED"');
  });
});