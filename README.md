# Cynbit Connect

## [Open the live application →](https://cynbit-connect.vercel.app)

The application is deployed on Vercel with a Neon PostgreSQL database.
[Start an enquiry](https://cynbit-connect.vercel.app/enquiry) ·
[Track an enquiry](https://cynbit-connect.vercel.app/track) ·
[Admin sign-in](https://cynbit-connect.vercel.app/admin/login)

**Author:** Prince Koladiya · Full Stack Developer Intern assessment

A complete enquiry workflow built on the public Cynbit homepage design, with separate business and student enquiry paths, secure progress tracking, customer communication, staff management, reporting and consultation scheduling.

The homepage was captured from the public HTML/CSS and brand assets with the candidate's stated permission for this assessment. It preserves the eight principal sections, typography, palette, logo, iconography and published content, and adds local enquiry entry points to relevant cards. Public website scripts, analytics and external production form submission are excluded. Navigation to Services, Products, Careers, BitElevate and other original information pages opens the official website in the same tab. This application is independent of the company's production database; deploying it does not change cynbit.in.

## Feature inventory

| Area | Implemented |
|---|---|
| Homepage | Original section markup and self-hosted design assets, dropdown and mobile navigation, audience choices and saved preference, contextual enquiry actions |
| Enquiry | Business or student fields, requirements/contact/review steps, preselected service/product/lab, inline errors, consent, honeypot, rate-limit, idempotent insert, reference and private tracking key |
| Tracking | Protected lookup, historical statuses and notes, progress download, customer replies and consultation requests |
| Admin | Sign in/out with expiring revocable sessions, search, pagination, filters, priority, follow-up dates, public notes, internal notes, two-way messages, status history, consultation confirmation/cancellation |
| Analytics | Database-derived 30-day trend, categories, status counts, resolution rate, average response, unanswered enquiries beyond 24 hours |
| Integrations | SMTP confirmation and status/message notifications, durable notification outbox and retry, optional AI summary through OpenAI API, local summary without an API key |
| Export/recovery | Admin CSV, visitor summary download, browser print-to-PDF, opt-in non-sensitive draft recovery with 24-hour expiry |
| Engineering | Postgres migration, server-side Zod validation, signed HTTP-only sessions, private tracking token hashes, Docker Compose, GitHub Actions, Vitest and Playwright |

## Architecture

```mermaid
flowchart LR
 V[Business or student] --> H[Homepage and contextual CTA]
 H --> W[Multi-step enquiry wizard]
 W --> R[Review]
 R --> API[Next.js route handlers]
 API --> Z[Zod schema and rate limiting]
 Z --> DB[(PostgreSQL via Prisma)]
 DB --> ACK[Reference and private key]
 ACK --> T[Secure tracking]
 T --> API
 A[Admin] --> AUTH[Signed session and DB authorization]
 AUTH --> API
 API --> N[Notification outbox]
 N --> SMTP[Configured SMTP]
 API --> AI[Optional AI provider]
```

```mermaid
sequenceDiagram
 participant V as Visitor
 participant N as Next.js
 participant D as PostgreSQL
 participant A as Admin
 V->>N: Choose category and submit reviewed enquiry
 N->>D: Transaction: enquiry, history, notification
 N-->>V: Reference + private token
 A->>N: Authenticate
 A->>N: Review and update enquiry
 N->>D: Transaction: state + history
 V->>N: Reference + token
 N-->>V: Public history and messages only
 A->>N: Request information
 V->>N: Reply securely
 V->>N: Request consultation slot
 A->>N: Confirm or cancel appointment
```

```mermaid
stateDiagram-v2
 [*] --> NEW
 NEW --> UNDER_REVIEW
 UNDER_REVIEW --> WAITING_INFO
 WAITING_INFO --> UNDER_REVIEW
 UNDER_REVIEW --> OVERVIEW_READY
 NEW --> CLOSED
 UNDER_REVIEW --> CLOSED
 WAITING_INFO --> CLOSED
 OVERVIEW_READY --> CLOSED
```

```mermaid
erDiagram
 ENQUIRY ||--o{ HISTORY : records
 ENQUIRY ||--o{ MESSAGE : receives
 ENQUIRY ||--o{ NOTE : has
 ENQUIRY ||--o| APPOINTMENT : requests
 ENQUIRY ||--o{ NOTIFICATION : queues
```

## Technology

Next.js 15 App Router · React 19 · TypeScript · Tailwind CSS · Prisma 6 · PostgreSQL · Zod · jose · bcryptjs · Nodemailer · Recharts · Vitest · Playwright. Target Node.js 22 LTS. CSS and fonts from public homepage assets are stored locally under public/original; the new application screens use the same design tokens.

## Local installation (Windows)

Install Node.js 22 LTS and PostgreSQL, or install Docker Desktop. Extract this archive and open PowerShell in the project folder.

```powershell
npm ci
Copy-Item .env.example .env
node -e "console.log(require('bcryptjs').hashSync('choose-your-own-long-password',12))"
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Edit .env: set DATABASE_URL to your PostgreSQL connection, ADMIN_EMAIL to your desired sign-in email, ADMIN_PASSWORD_HASH to the generated bcrypt hash, SESSION_SECRET and IP_HASH_SECRET to separate freshly generated values. Set APP_URL=http://localhost:3000 when using the default `npm run dev` port. Generate the password hash locally without committing your password. Wrap the bcrypt hash in single quotes in .env; Next.js expands dollar signs in .env files, so **escape each dollar sign as backslash-dollar** for local Next.js loading, or pass ADMIN_PASSWORD_HASH directly as a process environment variable. For Docker Compose, use the literal hash inside single quotes in .env (Compose treats single quoted values literally). If the hash fails on local setup, use PowerShell `$env:ADMIN_PASSWORD_HASH = 'your-literal-hash'` before starting the server.

Create the database (e.g. connect) using PostgreSQL or a hosted Neon/Supabase project. Then:

```powershell
npm run db:migrate
npm run dev
```

Open http://localhost:3000. Admin login: http://localhost:3000/admin/login. Tracking: http://localhost:3000/track.

### Docker Compose

Copy .env.example to .env, set POSTGRES_PASSWORD to a random URL-safe password and the credentials listed above. Use plain literal bcrypt hash single-quoted in the Compose environment file. Keep APP_URL=http://localhost:3001 and COOKIE_SECURE=false for local testing.

```sh
docker compose up --build
```

Compose starts a PostgreSQL 16 service with a persistent volume, waits for it to be healthy and applies the committed migration before starting the Next.js production server at http://localhost:3001. To stop use docker compose down (the database volume remains). Do not use down -v unless you intend to remove all stored enquiries.

### Production hosting

- Deploy the Docker image on a Node/container platform, or deploy the Next.js project on Vercel with a managed PostgreSQL database.
- Set required environment variables in the hosting environment. Use the literal bcrypt hash in the environment settings (no escaping there).
- Run `npm run db:migrate` against the production database before switching traffic. Never use reset on a live database.
- Set APP_URL to your deployed HTTPS origin, COOKIE_SECURE=true, and TRUST_PROXY=true only when behind a trusted proxy that strips/overwrites X-Forwarded-For. Without a trusted proxy, the app deliberately uses a single shared rate-limit bucket.
- Configure SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_APP_PASSWORD and SMTP_FROM for actual delivery. Use a mailbox/provider authorized to send those messages. Without SMTP, notifications stay pending. The current Vercel deployment does not have SMTP configured.
- Configure OPENAI_API_KEY and optionally OPENAI_MODEL for AI summarization. The admin explicitly confirms the transmission of enquiry text before requesting AI. Without an API key the local extractive summary still works.
- The appointment scheduler offers pre-defined half-hour starts over the next two weeks on weekdays, displayed in each visitor’s local timezone. It manages appointment requests in the database; administrator confirmation is required. It does not create an external calendar invite or video meeting automatically.
- This application is indexed off by default because it is an independent assessment project. Coordinate official branding, content, privacy notice, production URL and data retention requirements before accepting actual customers.

## Tests and CI

```sh
npm run typecheck
npm test
npm run build
# Start the application against an isolated test database first.
npm run test:integration
npx playwright install chromium
npm run test:e2e
```

For E2E: use an isolated PostgreSQL database, migrate it, set ADMIN_EMAIL=admin@example.test, TEST_ADMIN_PASSWORD=test-admin-password and ADMIN_PASSWORD_HASH to the bcrypt hash of the test administrator password. Start the server on port 3000. Never run E2E against production; it creates test enquiries. PLAYWRIGHT_CHROMIUM_EXECUTABLE may specify an installed Chromium executable. TEST_BASE_URL overrides the base URL. GitHub Actions creates a PostgreSQL service, installs, migrates, tests, builds and checks the Docker image.

## Security model

- Enquiry tracking needs both reference and 256-bit HMAC-derived tracking credential. The database stores only a SHA-256 hash, and the tracking API returns whitelisted fields. Never share the tracking key publicly.
- Administrator login uses bcrypt password verification, signed jose sessions, a DB-backed revocable session, expiry, SameSite Strict and HTTP-only cookies.
- Origin checks protect state-changing requests, and all admin API operations enforce session authorization. Rate limiting uses atomic PostgreSQL upserts and keyed IP hashes.
- User-generated text renders through React's escaping; CSV values are escaped and formula prefixes neutralized. Status changes and their history are recorded atomically, with an optimistic concurrency check.
- No production Cynbit endpoint is called by the enquiry workflow. The only intentional external services are official navigation, optional SMTP and explicitly requested AI summary.
- For production, set a trusted proxy configuration, use backups and monitoring, establish privacy and retention policies and perform an independent security review.

## Project structure

```
src/app/                       Next.js pages and API route handlers
src/components/                Homepage, wizard, tracking, dashboard and details
src/lib/                       Shared categories, transitions and validation
src/server/                    Database, security and notification delivery
prisma/                        Schema and SQL migration
public/                        Local authorized homepage brand and style assets
tests/                         Unit and end-to-end validations
.github/workflows/             CI workflow
Dockerfile, compose.yaml       Container setup
```

## Validation and limitations

See docs/VALIDATION.md for the checks actually run in the development workspace. The source archive contains no credentials, database contents or dependencies. External email and AI functionality require configured service credentials, and real deployment requires the user's hosting setup. The homepage uses the captured rendered markup and CSS rather than Cynbit's proprietary React source; original dynamic decorative animations are replaced by stable rendered states for performance/accessibility, and official non-home routes remain external. It is not a live integration with Cynbit's internal systems.

The original PRD is included in docs; this revision implements its P0/P1 requirements plus the later requested extensions.

## Git history

The ZIP includes a separate Git bundle, `cynbit-connect-history.bundle`. To restore the clean commit history rather than starting with the extracted source alone, run `git clone cynbit-connect-history.bundle cynbit-connect-repo` from the directory containing the bundle. Then set your own GitHub remote and push. The bundle excludes secrets, generated files and database records.
