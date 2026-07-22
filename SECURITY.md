Security

This document explains the security controls built into RxCart and the reasoning behind each one. I wrote it for the viva — it maps what I built to the attacks it defends against.

Password storage

Passwords are hashed with Argon2id using parameters OWASP recommends for 2024: 19 MiB memory cost, time cost 2, parallelism 1. I chose Argon2id over bcrypt because it resists both GPU-based cracking and side-channel attacks simultaneously. The salt is generated automatically by the library — I never store or manage it separately. Plaintext passwords never touch the database or any log.

Login hardening

Several independent layers protect the login endpoint:

Per-account progressive lockout. After 5 consecutive failed attempts, the account locks for 15 minutes. The counter resets on a successful login. This stops targeted brute-force against a specific account.

Per-IP rate limiting. The login route allows 10 attempts per 15 minutes per IP address, regardless of which accounts are targeted. This is a separate layer from the account lockout — both must be defeated independently.

Timing-attack defence. If someone submits an email that doesn't exist in the database, a naive implementation returns instantly, while a real account with a wrong password takes time to hash-verify. An attacker can enumerate valid email addresses just from response timing. To prevent this, I run a full Argon2id verification against a dummy hash even when the email isn't found, so both paths take approximately the same time.

Generic error messages. "Invalid email or password" is returned for both wrong email and wrong password. The response never reveals whether the email exists.

Session management — JWT + rotating refresh tokens

Access tokens are short-lived JWTs (15 minutes). They carry a purpose: "access" claim so they cannot be confused with other token types.

Refresh tokens live in an httpOnly cookie scoped to /api/auth. Being httpOnly means JavaScript on the page cannot read them, which eliminates XSS-based token theft. The cookie is also scoped so it's only ever sent to the authentication endpoints.

Each refresh token is single-use. When you refresh, the old token is invalidated and a new one issued — this is token rotation.

On top of rotation, I implemented reuse detection. The server stores a SHA-256 hash of each session's token ID — never the token itself. If a refresh token that has already been rotated is presented again, this indicates a stolen token being replayed. The response is to immediately invalidate all sessions for that user, not just the suspicious one. This means either the legitimate user or the attacker triggers the detection on next use, and both are forced to re-authenticate.

Multi-factor authentication

MFA uses TOTP (time-based one-time passwords, RFC 6238) — the same standard as Google Authenticator and Authy. I used the otplib v13 library with its audited @noble cryptographic backend.

The TOTP secret is encrypted at rest using AES-256-GCM before being stored. A database breach exposes ciphertext, not usable secrets.

Login is two-phase when MFA is enabled. After a correct password, the server issues a short-lived token (5 minutes) whose only permitted use is completing the MFA step. It carries a purpose: "mfa" claim and will be rejected by any other endpoint. The password alone earns nothing — no cookies are set until the OTP is verified.

Backup codes. 8 single-use recovery codes are generated when MFA is first activated. They are stored as SHA-256 hashes. Each code can only be used once — it is removed from the database on consumption.

Role-based access control and separation of duties

Four roles: customer, pharmacist, admin, and unauthenticated guest. What I'm proud of here isn't just the roles — it's the deliberate separation of duties:

Admins cannot view prescription documents. Admin operations cover catalogue management, order pipeline, and user role changes. Medical documents are outside their scope — a request returns 403. This means a compromised admin account cannot access patient prescriptions.
Admins cannot grant admin. Role changes are restricted to flipping a user between customer and pharmacist. The admin role cannot be assigned through the application.
Pharmacists see only the prescription review queue. No access to cart, orders, or admin functions.
Self-registration always creates customers. The role field is never accepted from the client — it is set server-side on every registration.
Prescription documents

Prescriptions are the most sensitive data in the system. Several controls protect them:

Magic-byte verification. The file extension and declared MIME type from the browser are not trusted. I read the first bytes of every upload and verify them against the actual signatures for JPEG, PNG, WEBP, and PDF. A renamed executable will be rejected.

Encryption at rest. Files are encrypted with AES-256-GCM before being written to disk. The encryption key lives in the environment, not the database. A stolen database reveals nothing about the file contents.

UUID filenames outside the public folder. Files are stored with random UUID names in a directory that is not web-accessible. There is no guessable path.

Signed, short-lived access URLs. To open a prescription document, a time-limited signed URL is generated (5-minute expiry). An expired or tampered URL returns 404, not 403. A 403 would confirm the document exists; a 404 reveals nothing.

Single-use per medicine. An approved prescription is bound to the specific medicines the pharmacist authorised. Each medicine can only be purchased once against it — reusing an old approval is not possible.

Quantity limits for controlled medicines

Controlled medicines have two independent caps enforced server-side:

Per-order maximum: enforced at checkout from the medicine schema.
Rolling 30-day total: the server queries real order history for the past 30 days before allowing a checkout. This cap cannot be bypassed by placing multiple separate orders, using multiple prescriptions, or any other means — it checks actual purchase records.
Input validation and injection defence

NoSQL injection. I use express-mongo-sanitize to strip any keys beginning with $ or containing . from request bodies. User input used in regex searches is also escaped before the query is built.

Mass assignment. Every request body is validated against a strict Zod schema (.strict() mode). Unexpected fields are rejected. You cannot add role: "admin" to a profile update and have it accepted.

Payload limits. JSON bodies are capped at 20 KB. File uploads are capped at 5 MB.

Payment verification

Both eSewa and Khalti are verified server-side after every payment callback. The browser redirect that says "payment successful" is never trusted on its own — the server independently calls the gateway's status API to confirm the transaction before marking an order as paid. eSewa responses are also HMAC-SHA256 verified. Verification is idempotent so a replayed callback cannot double-process an order.

Audit logging

Security-relevant events are written to an audit log with the user identity, IP address, and timestamp:

Successful and failed logins
Account lockouts
Token refresh and reuse detection
MFA enable, disable, and verification attempts
Backup code use
Prescription uploads, approvals, and rejections
Document views
Role changes
Refund lifecycle events

Logs are retained for 90 days via a MongoDB TTL index, then automatically deleted. This satisfies the data minimisation principle — logs are kept long enough for security investigation but not indefinitely.

CAPTCHA

Cloudflare Turnstile is integrated on the login and registration endpoints. The verification is server-side — the client-side widget passing is never trusted on its own. The backend calls Cloudflare's Siteverify API with the token before proceeding. If Cloudflare is unreachable, the request is rejected (fail closed, not fail open). This adds a bot and automation defence layer on top of the existing per-account lockout and per-IP rate limiting.