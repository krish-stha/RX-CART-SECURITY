import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";

const trustedOrigin = "http://localhost:3000";

describe("RxCart HTTP security baseline", () => {
  it("returns a healthy API response", async () => {
    const response = await request(app).get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ success: true });
  });

  it("does not disclose Express through X-Powered-By", async () => {
    const response = await request(app).get("/api/health");
    expect(response.headers["x-powered-by"]).toBeUndefined();
  });

  it("sets defensive browser security headers", async () => {
    const response = await request(app).get("/api/health");
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-frame-options"]).toBe("DENY");
    expect(response.headers["referrer-policy"]).toBe("no-referrer");
    expect(response.headers["permissions-policy"]).toContain("camera=()");
    expect(response.headers["x-permitted-cross-domain-policies"]).toBe("none");
  });

  it("allows the configured frontend origin with credentials", async () => {
    const response = await request(app)
      .get("/api/health")
      .set("Origin", trustedOrigin);
    expect(response.headers["access-control-allow-origin"]).toBe(trustedOrigin);
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
  });

  it("does not grant CORS access to an untrusted origin", async () => {
    const response = await request(app)
      .get("/api/health")
      .set("Origin", "https://attacker.example");
    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("answers trusted CORS preflight requests safely", async () => {
    const response = await request(app)
      .options("/api/cart")
      .set("Origin", trustedOrigin)
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "content-type,x-csrf-token");
    expect(response.status).toBe(204);
    expect(response.headers["access-control-allow-origin"]).toBe(trustedOrigin);
  });

  it("rejects unsafe requests whose origin cannot be verified", async () => {
    const response = await request(app)
      .post("/api/contact")
      .send({ name: "Test", email: "test@example.com", message: "Hello" });
    expect(response.status).toBe(403);
    expect(JSON.stringify(response.body)).toContain("origin");
  });

  it("rejects protected unsafe requests without a CSRF token", async () => {
    const response = await request(app)
      .post("/api/cart")
      .set("Origin", trustedOrigin)
      .send({ medicineId: "507f1f77bcf86cd799439011", quantity: 1 });
    expect(response.status).toBe(403);
    expect(JSON.stringify(response.body)).toContain("CSRF");
  });

  it("does not require CSRF tokens for safe GET requests", async () => {
    const response = await request(app).get("/api/health");
    expect(response.status).not.toBe(403);
  });

  it("rejects oversized JSON request bodies", async () => {
    const response = await request(app)
      .post("/api/contact")
      .set("Origin", trustedOrigin)
      .set("Content-Type", "application/json")
      .send({ payload: "x".repeat(2 * 1024 * 1024 + 1024) });
    expect(response.status).toBe(413);
  });

  it("returns a controlled response for unknown API routes", async () => {
    const response = await request(app).get("/api/this-route-does-not-exist");
    expect(response.status).toBe(404);
    expect(response.body).toBeTypeOf("object");
  });
});