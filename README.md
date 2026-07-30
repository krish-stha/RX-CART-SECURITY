RxCart Online Pharmacy

A secure online pharmacy built for my Security module at university. The focus was on implementing real security controls, not just adding authentication, but understanding what each control actually defends against and building it correctly. See SECURITY.md for the full breakdown.

Stack: Node.js 22 + Express + TypeScript + MongoDB on the backend. Next.js 16 + Tailwind CSS v4 on the frontend.

What it does
Browse and buy over-the-counter medicines without any extra steps
Prescription medicines require uploading a valid prescription, a licensed pharmacist reviews it before the order proceeds
Accounts with optional two-factor authentication (TOTP, Google Authenticator compatible)
Role	What they can do
Guest	Browse catalogue, view public tracking page, submit contact form
Customer	Everything guest can + cart, checkout, orders, prescriptions, account, refunds
Pharmacist	Prescription review queue only , approve/reject with authorised medicines
Admin	Catalogue management, order pipeline, user role changes, audit log, refunds, messages , but cannot view prescription documents and cannot grant admin
Cash on delivery, eSewa, and Khalti payments
Every order gets a tracking number at placement . shareable public link, no login needed to check status
Refund request system with admin review workflow
Contact form with admin messaging dashboard and reference code for guests
Running it locally

You'll need Node.js 22+ and MongoDB installed and running.

1. Start MongoDB

On Windows, MongoDB usually runs as a service:

powershell
net start MongoDB

Run PowerShell as Administrator if you get an access error.

2. Backend
powershell
cd backend
npm install

Copy .env.example to .env and fill in the values. The file has a comment on each one.

Seed the database with categories, medicines, and the admin/pharmacist accounts:

powershell
npx tsx src/database/seed.ts

Start the server:

powershell
npm run dev

Backend runs on http://localhost:5000.

3. Frontend

In a second terminal:

powershell
cd frontend
npm install
npm run dev

Frontend runs on http://localhost:3000.

Test accounts

The seed script creates these two accounts. Register normally through the site to get a customer account.

Role	Email	Password
Admin	admin@rxcart.com	Admin@Pass1
Pharmacist	pharmacist@rxcart.com	Pharma@Pass1
Payment sandbox credentials

eSewa (test environment):

Login ID: 9806800001
Password: Nepal@123
OTP: 123456

Khalti (get your own free sandbox key at test-admin.khalti.com):

Test wallet: 9800000000
MPIN: 1111
OTP: 987654
Demo walkthrough

It covers every major feature and most of the security controls.

1. Registration and MFA setup Register a new customer account. Go to Account ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Security and enable two-factor authentication , scan the QR code with Google Authenticator, enter a code to confirm. Log out and back in to show the second step now being required. This demonstrates: Argon2id password hashing, AES-256-GCM encrypted TOTP secret, two-phase login with purpose-claim tokens.

2. CAPTCHA On the login page, show the Turnstile widget. Then demonstrate server-side enforcement: hit the login endpoint directly without a token and get a 400. This shows the check is real, not cosmetic.

3. Buy an OTC medicine Add a non-prescription medicine to the cart, fill in delivery address and contact number, place with cash on delivery. Show the cart badge in the navbar updating in real time.

4. Upload a prescription Add a prescription medicine. Try uploading a non-image file to show magic-byte rejection. Upload a real file , it goes to the pharmacist queue.

5. Pharmacist review Log in as the pharmacist. Open the prescription , the document view is logged in the audit trail. Approve it, selecting which medicines are authorised.

6. Complete the prescription order Back as the customer , the approved prescription appears. Check out. Try reusing the same prescription for another order to show single-use enforcement.

7. Online payment Place an order with eSewa or Khalti. Show the sandbox flow. Explain that the server calls the gateway's status API to confirm payment , the browser redirect alone is not trusted.

8. Order tracking Open the tracking link in a private/incognito window , it works with no login. As admin, advance the order through the pipeline and show the status updating live.

9. Cancel and refund Cancel a paid online order as the customer , show it automatically creates a refund request. As admin, approve and complete the refund.

10. Security controls Show the audit log filtered to failed logins and token reuse events. Then demonstrate separation of duties: log in as admin and attempt to view a prescription document , returns 403. Attempt to assign the admin role to another user , blocked.

11. Brute-force lockout (optional) Submit five wrong passwords on the same account. The sixth attempt returns 423 (account locked). Show the audit log entry.

Project structure
backend/
  src/
    config/       environment validation
    models/       mongoose schemas
    services/     business logic
    controllers/  request handlers
    routes/       API endpoints
    middlewares/  auth, validation, error handling
    utils/        crypto, tokens, captcha, helpers
    database/     seed script

frontend/
  app/            pages (Next.js App Router)
  components/     shared UI components
  context/        auth and settings providers
  lib/            API client, types, format helpers

<!-- RXCART_DOCKER_START -->

## Docker deployment

RxCart includes a reproducible Docker environment containing the Next.js frontend, Express API, and MongoDB database. MongoDB is isolated on an internal network, application containers run as non-root users, persistent data is stored in named volumes, and service health checks control startup order.

### Files

- `compose.yml`
- `frontend/Dockerfile`
- `frontend/.dockerignore`
- `backend/Dockerfile`
- `backend/.dockerignore`
- `.env.docker.example`

The installer generates `.env.docker` locally with random development secrets. That file is ignored by Git and must not be committed.

### Start

```powershell
cd "C:\Users\97798\Developer\RxCart"
docker compose --env-file .env.docker -f compose.yml up -d --build
```

Open the frontend at `http://localhost:3000`. The API health endpoint is available at `http://localhost:5000/api/health`.

### Status and logs

```powershell
docker compose --env-file .env.docker -f compose.yml ps
docker compose --env-file .env.docker -f compose.yml logs --tail=100
```

### Stop

```powershell
docker compose --env-file .env.docker -f compose.yml down
```

To also remove development database and upload volumes:

```powershell
docker compose --env-file .env.docker -f compose.yml down -v
```

### Rebuild after code changes

```powershell
docker compose --env-file .env.docker -f compose.yml up -d --build
```

The Docker configuration is implemented in the repository. Local container execution requires a working Docker installation on the host machine.

<!-- RXCART_DOCKER_END -->

## Automated Security Testing

RxCart includes a Vitest and Supertest security regression suite covering API health, security headers, CORS, CSRF enforcement, request-size limits, controlled 404 responses, session-bound CSRF tokens, and source-level guards for critical security configuration.

Run from the backend directory:

```bash
npm test
npm run test:security
npm run test:coverage
```

The HTML coverage report is generated in `backend/coverage/` and is excluded from version control.
## Continuous Integration and Security Automation

RxCart includes GitHub Actions automation under `.github/workflows`:

- `ci.yml` installs dependencies with `npm ci`, type-checks and builds the backend, runs the automated security suite with coverage, lints and builds the frontend, and checks production dependencies for high-severity vulnerabilities.
- `codeql.yml` performs JavaScript and TypeScript static security analysis on pushes, pull requests, a weekly schedule, and manual runs.
- `dependency-review.yml` checks pull requests for newly introduced high-severity vulnerable dependencies.
- `.github/dependabot.yml` schedules weekly dependency and GitHub Actions update pull requests.

The CI jobs use temporary test-only environment values. Real application secrets are never stored in workflow files.