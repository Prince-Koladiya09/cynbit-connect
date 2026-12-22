# Cynbit Connect Technical Report

**Project author** — Prince Koladiya  
**Revision** — 22 December 2026  
**Evidence** — [validation record](VALIDATION.md) and [saved audit results](test-results/ui-audit/)

## 1. Problem statement

Cynbit's public pages present several entry points for business services and student programs. A visitor needs a way to submit requirements in context and check progress later. Staff need one place to review those requests, prioritize them, communicate securely and confirm consultations. This assessment extends the public visitor journey with a standalone application and its own data. It makes no assumptions about Cynbit's private systems.

The acceptance criteria are a responsive homepage with clear business and student actions, validated submissions with a receipt, private progress tracking, a protected staff inbox, and an enquiry history that records status changes. The dashboard provides filters, analytics and CSV export. The latest interface revision places the enquiry actions below the hero copy, keeps bottom navigation within the mobile viewport, puts status editing with the enquiry history, and removes the Email delivery card and retry control from the dashboard.

## 2. Technical stack and decisions

| Layer | Choice | Reason and trade-off |
|---|---|---|
| Web framework | Next.js 15.5.31 App Router, React 19.1.1, TypeScript 5.9.3 | Pages and APIs share a deployable application and data contracts. Browser interactions use client components. Private admin pages check sessions on the server. |
| UI | Tailwind CSS 3.4, local stylesheets and font assets, Recharts 2.15 | Reuses the captured homepage styling and supports responsive forms and database-derived charts. Recharts increases the dashboard's first-load JavaScript. |
| Data | PostgreSQL with Prisma 6.19 | Foreign keys, unique constraints and transactions enforce relationships, prevent duplicate request IDs and keep status changes consistent. PostgreSQL is required for workflow tests. |
| Validation | Zod 3.25 | Shared validation gives the form early feedback and lets route handlers validate independently of the browser. |
| Admin and tracking | bcryptjs, jose and Node.js crypto APIs | A configured administrator password, revocable session, and separate private tracking credential support the two access patterns. |
| Integrations | Nodemailer with PostgreSQL outbox, optional OpenAI API, local summary | Delivery attempts are decoupled from the enquiry transaction. The local summary works without an external API. External AI requires configuration and explicit administrator confirmation. |
| Verification and delivery | Vitest, Playwright, Lighthouse, axe, Docker Compose and GitHub Actions | Unit, API and browser tests cover different failure modes. Lighthouse and axe add repeatable measurements and automated findings. |

## 3. Architecture and interfaces

```mermaid
flowchart LR
  V["Business or student visitor"] --> WEB["Next.js homepage, enquiry wizard and tracking"]
  A["Administrator"] --> ADM["Protected dashboard and enquiry detail"]
  WEB --> API["Route handlers and shared validation"]
  ADM --> API
  API --> DB[("PostgreSQL through Prisma")]
  API --> WORK["Notification processing"]
  WORK --> DB
  WORK --> SMTP["Configured SMTP provider"]
  API --> AI["Optional external summary provider"]
```

| Route | Purpose |
|---|---|
| `/`, `/enquiry` | Establish context, choose an audience and category, complete requirements and contact fields, review and submit. |
| `/track` | Look up an enquiry with a reference and private key. View visitor-visible history and messages, reply and request a consultation. |
| `/admin/login`, `/admin` | Sign in, review analytics, filter or page through the inbox, and export CSV. |
| `/admin/enquiries/[id]` | Change status, priority and follow-up. Write public updates, internal notes and messages. Handle consultations and summaries. |
| `POST /api/enquiries` | Validate and persist a new enquiry. A repeated request ID returns the existing receipt for the same submitter. |
| `POST /api/track` and related actions | Return the public record, handle replies, list available slots and create bookings. |
| `/api/admin/*` | Authenticate and revoke sessions, list and update enquiries, compute analytics and export records. |

## 4. Implementation

**Homepage and forms.** The home screen uses local copies of the rendered design assets and Next.js components for the enquiry features. The action row connects directly to the business and student forms. The fixed bottom navigation is a five-column mobile grid and is hidden from 768 px upward. The wizard validates each step, offers a review and uses an explicit consent control. Opt-in draft recovery saves non-sensitive selections for up to 24 hours. Successful submission supplies the reference and tracking key. Official non-home destinations still link to Cynbit.

**Staff workflow.** The dashboard fetches paginated records and analytics. The detail page combines status editing and history. It enforces the allowed transitions in both the UI and API, preserves priority and follow-up fields, and records public changes alongside the enquiry update in a transaction. The API uses an optimistic concurrency check on the current record. Customer-facing messages and staff-only notes remain separate. The removed Email delivery card had shown the outbox totals and offered retries. The underlying delivery queue, notification API, customer contact fields and in-app messages remain available.

**Data and scheduling.** PostgreSQL stores enquiries, history, messages, internal notes, appointments, notifications, admin sessions and rate-limit counters. The request ID and reference are unique. Appointment start times are unique, preventing competing bookings for the same time. Customers request a weekday slot and staff confirm or cancel it. The app does not create external calendar events.

```mermaid
erDiagram
  ENQUIRY ||--o{ HISTORY : records
  ENQUIRY ||--o{ MESSAGE : receives
  ENQUIRY ||--o{ NOTE : has
  ENQUIRY ||--o| APPOINTMENT : requests
  ENQUIRY ||--o{ NOTIFICATION : queues
  ENQUIRY {
    uuid id PK
    string referenceId UK
    string requestId UK
    string tokenHash
    string status
    datetime followUp
  }
  APPOINTMENT {
    uuid id PK
    uuid enquiryId FK
    datetime startsAt UK
    string status
  }
```

```mermaid
sequenceDiagram
  actor Visitor
  participant App
  participant DB as PostgreSQL
  actor Admin
  Visitor->>App: Submit reviewed requirements
  App->>DB: Transaction creates enquiry, history and outbox entry
  App-->>Visitor: Reference and private tracking key
  Admin->>App: Sign in and change status
  App->>DB: Check session and save change with history
  Visitor->>App: Look up with reference and key
  App-->>Visitor: Return public status, history and messages
  Visitor->>App: Request a consultation
  Admin->>App: Confirm or cancel the request
```

```mermaid
stateDiagram-v2
  [*] --> Received
  Received --> UnderReview
  Received --> Closed
  UnderReview --> WaitingForInformation
  UnderReview --> OverviewReady
  UnderReview --> Closed
  WaitingForInformation --> UnderReview
  WaitingForInformation --> Closed
  OverviewReady --> Closed
```

**Privacy and reliability.** Admin cookies are HTTP-only and have an expiry. Each session is checked against a database record so sign-out can revoke it. Tracking responses expose selected fields and exclude contact email, internal notes and credential hashes. Request validation, origin checks and rate limits apply at the API. Notification entries are stored before delivery is attempted so an SMTP failure does not lose the enquiry. Production configuration requires HTTPS, strong secrets and an approved retention and access policy. No production security assessment is claimed.

## 5. Verification and measured results

Section 8 provides the full validation record, measurements, limitations and reproduction instructions. Evidence includes production build logs, Vitest, API integration, Playwright journeys, responsive screenshots, automated accessibility findings, browser interaction timings and traces, Lighthouse page metrics, and React profiling where supported by the development build.

The Lighthouse mobile homepage scored **71/100 for performance** and **83/100 for accessibility** in one local run. Its LCP was 2.85 seconds and total blocking time was 1.14 seconds. Axe reported four homepage rule violations, covering contrast, link identification and list structure. The other six scanned page states had no automated violations. These results need manual accessibility review. The development React profile recorded a maximum Dashboard render of 55.1 ms in eight observed commits. Results and test conditions appear in Section 8.

The production build reported **116 kB** of first-load JavaScript for the homepage, **124 kB** for the enquiry route, **109 kB** for tracking, **107 kB** for login and **218 kB** for the admin dashboard. These are Next.js build estimates. Use the browser measurements for actual test-run transfer sizes and page paint timings. The expensive dashboard is a sensible starting point for an asset and chart review.

## 6. Running and operating the application

Use the lockfile and project scripts for dependency installation and Prisma generation. Configure `DATABASE_URL`, `APP_URL`, the administrator email and password hash, and separate session and IP hashing secrets. Run `npm run db:migrate`, `npm run build`, and `npm start`. The [README](../README.md) covers local development and Docker Compose. Do not reuse test accounts or test secrets in a deployed instance. Configure optional SMTP and AI credentials through deployment secrets when those integrations are approved.

The deployed application is available at [cynbit-connect.vercel.app](https://cynbit-connect.vercel.app). The Vercel project uses Node.js 22 and a Neon PostgreSQL database in Singapore. GitHub is connected to the project, with `main` as the production branch. The committed database migration was applied to Neon before launch. Public homepage, enquiry, tracking and admin login pages returned HTTP 200, and an empty same-origin enquiry request returned the expected HTTP 400 validation response. A live admin sign-in and complete live enquiry journey were not exercised in that launch check.

For local development, `npm run dev` uses port 3100. Docker Compose also exposes the app on port 3100. The local app and the production deployment use separate database configurations. SMTP and the optional external AI integration were unconfigured at deployment. Email notifications remain queued until SMTP is configured.

GitHub Actions can verify the application on changes. For local or CI integration and browser runs, use a dedicated database, a clean browser profile, fictional data and a disposable admin account. Back up production data, monitor delivery and API errors, and review retention, branding and integration policies before connecting the application to the live company workflow.

## 7. Limits and follow-up

- The assessment has its own app and database. Official registrations, newsletter links, company pages and the calendar workflow remain separate.
- Local timings and simulated device conditions provide repeatable comparisons. Field data and representative usability sessions are needed to measure real-user responsiveness, completion and satisfaction.
- Automated accessibility rules identify specific issues. Keyboard checks and assistive technology testing remain necessary to evaluate conformance.
- Third-party SMTP, AI and production hosting behavior depend on deployment configuration. The current validation record distinguishes historical checks, current checks and workflows without live provider testing.

## 8. Validation and audit results

This record covers the local audit of the current standalone Cynbit Connect application. Tests used fictional records in a dedicated PostgreSQL database and a local Next.js production build. Chrome 159.0.8154.108, Lighthouse 13.9.1, axe-core/playwright 4.14.1 and Node 24.15.0 were used. Lighthouse runs were single samples, so results are directional rather than a statistical benchmark.

### Functional verification

| Check | Result |
|---|---|
| Prisma migration on isolated database | Passed |
| Production build and TypeScript | Passed |
| Vitest | 3 tests passed |
| API integration | Passed validation, idempotency, both audiences, tracking, session and access checks, status updates, notes, messaging, appointment, summary, analytics and CSV |
| Playwright | 2 journeys passed, including status update and confirming the Email delivery card and retry button are absent |
| Viewport checks | 16 checks passed across home, enquiry, tracking and login at 320, 390, 768 and 1440 px, with no horizontal overflow |
| Keyboard | Mobile menu opened with Enter and closed with Escape. Login Tab order progressed from email to password to sign-in. |
| Admin UI | Dashboard and enquiry controls loaded, and the email delivery panel and retry control were absent. |

Raw logs, screenshots and data are in [test-results/ui-audit](test-results/ui-audit/). The browser audit includes one run of interaction timings, 43 ms for menu open, 429 ms for the wizard transition and 99 ms for filter response. These are local end-to-end automation timings and include Playwright and network overhead. The [compressed Chrome trace](test-results/ui-audit/interaction-trace.json.gz) covers the mobile menu and wizard actions and can be decompressed and loaded in Chrome DevTools Performance.

### Lighthouse

Scores are from one local production-build run per page and form factor. Mobile used Lighthouse's simulated throttling. Desktop used the audit script's desktop settings. LCP and total blocking time (TBT) are in milliseconds. These are lab measurements and do not measure real-user INP.

| Page | Device | Performance | Accessibility | Best practices | LCP ms | TBT ms | CLS |
|---|---|---:|---:|---:|---:|---:|---:|
| Home | Mobile | 71 | 83 | 100 | 2851 | 1141 | 0 |
| Home | Desktop | 100 | 87 | 100 | 574 | 0 | 0.013 |
| Enquiry | Mobile | 99 | 98 | 100 | 1211 | 92 | 0.019 |
| Enquiry | Desktop | 100 | 98 | 100 | 329 | 1 | 0.005 |
| Tracking | Mobile | 98 | 100 | 100 | 1222 | 142 | 0.031 |
| Tracking | Desktop | 100 | 100 | 100 | 332 | 0 | 0.001 |
| Login | Mobile | 99 | 100 | 100 | 1208 | 101 | 0.033 |
| Login | Desktop | 100 | 100 | 100 | 336 | 0 | 0 |

The mobile homepage is the main performance concern in this run. Lighthouse identified JavaScript and main-thread work among the opportunities. Detailed findings and byte weights are in [lighthouse.json](test-results/ui-audit/lighthouse.json). The run preceded the production rebuild used for the final browser audit, with the same application source.

### Accessibility

Axe was run at 390 px with WCAG 2 A/AA, 2.1 A/AA and 2.2 AA tags. It reported four rule violations on the homepage, affecting 45 contrast targets, one link in text, two list structures and nine list items. Each was reported with serious impact. The enquiry requirements and contact steps, tracking, login, dashboard and enquiry detail had no automated violations in the states scanned. The homepage and dashboard each had one rule needing manual review. The [browser audit JSON](test-results/ui-audit/browser-audit.json) contains selectors and rule links.

Automated results do not establish WCAG conformance. Screen reader testing, contrast review in context, keyboard coverage beyond the sampled actions, and testing with people remain outstanding.

### React component profiling

A development-mode DevTools hook captured 4 Home commits with a maximum observed duration of 6 ms, 56 Wizard commits with a maximum of 17.8 ms, 6 Login commits with a maximum of 3 ms, 8 Dashboard commits with a maximum of 55.1 ms, and 5 Detail commits with a maximum of 8.6 ms. These are individual local observed React render durations, include profiling overhead and are not production benchmarks. [Samples](test-results/ui-audit/react-profile.json) and the [summary](test-results/ui-audit/react-profile.txt) are preserved.

### Reproduction

The application tests use `npm run typecheck`, `npm test`, `npm run test:integration` and `npm run test:e2e`. Integration and end-to-end tests create enquiries and require an isolated migrated database, test admin credentials and a running server. Set `TEST_BASE_URL=http://localhost:3100` when testing the local development server. They must not target real customer data.

For the extra audits, install Lighthouse 13.9.1 and @axe-core/playwright 4.14.1 into `node_modules/.cache/cynbit-audit-tools` using `npm install --prefix node_modules/.cache/cynbit-audit-tools --no-save --package-lock=false lighthouse@13.9.1 @axe-core/playwright@4.14.1`. Set `TEST_BASE_URL`, `PLAYWRIGHT_CHROMIUM_EXECUTABLE`, `ADMIN_EMAIL` and `TEST_ADMIN_PASSWORD`, then run `node tests/audit-ui.mjs` and `node tests/audit-lighthouse.mjs`. These write into the audit directory. Run `tests/audit-react.mjs` against a separate development server via `PROFILE_BASE_URL`, then rebuild the production app before further production audits. Profiling may require troubleshooting the admin test session.

### Boundaries

No representative participant usability study, real-user metrics, screen-reader audit, hosted SMTP or external AI provider check was performed in this run. Historical SMTP and screenshot claims in older material are not evidence for this run. No production security review or accessibility certification is claimed.
