# Cynbit Connect: Product Requirements Document

| Item | Detail |
|---|---|
| Author | Prince Koladiya |
| Assessment | Full Stack Developer Intern, Improve Cynbit's Website |
| Version | 1.0, 22 December 2026 |
| Deadline | Thursday, 24 December, 02:47 AM |
| Type | Independent prototype, not an official Cynbit product |

## 1. Overview

**Improvement area:** the enquiry journey.

**Problem.** The Cynbit home page speaks to business clients and internship students on one page. Its business calls to action lead to a general contact form. The form promises a tailored overview, but the page shows no way to follow an enquiry afterwards.

**Solution.** Cynbit Connect gives each audience its own path, collects a relevant enquiry, returns a reference ID, shows progress publicly and lets an admin manage enquiries.

**Goals**
- A visitor reaches the right form within two clicks.
- Every saved enquiry has a trackable reference ID.
- A status change by the admin appears on the tracking page.
- Personal data is never exposed publicly.

**Not in scope:** service recommendation quiz, full student application pipeline, project demos, FAQ search, analytics, multiple admin roles, file uploads.

## 2. Users

| User | Needs |
|---|---|
| Business visitor | See services, request a project, follow progress |
| Student | Understand BitElevate, ask to join, follow progress |
| Admin | Find, review and update enquiries |

## 3. Features

P0 is required. P1 follows once all P0 items work.

### Module 1: Split home page

| ID | Priority | Feature | Acceptance criteria |
|---|---|---|---|
| F1.1 | P0 | Audience selection | "For Businesses" and "For Students" are visible without scrolling |
| F1.2 | P0 | Personalised content | Business: services, products, case studies, "Start a project". Student: tracks, 60-day journey, "Ask to join" |
| F1.3 | P1 | Saved preference | Choice survives a refresh, using `localStorage` |
| F1.4 | P0 | Switch audience | A toggle in the header works at any time |

`/?for=business` and `/?for=student` override the saved choice. With no choice, show both options.

### Module 2: Smart enquiry system

| ID | Priority | Feature | Acceptance criteria |
|---|---|---|---|
| F2.1 | P0 | Conditional form | Fields change by audience; errors appear beside fields |
| F2.2 | P0 | Secure submission | Server validation, honeypot, rate limit, consent checkbox |
| F2.3 | P0 | Reference ID | Random, unique, shown with a copy button |
| F2.4 | P0 | Status tracking | Shows stage, last update and public note only |
| F2.5 | P1 | Confirmation email | Sent with the ID; a failed email does not lose the enquiry |

| Field | Business | Student |
|---|---|---|
| Name, email, message | Required | Required |
| Company, industry | Optional | Hidden |
| Service needed | Required | Hidden |
| Budget range, timeline | Optional | Hidden |
| BitElevate track | Hidden | Required |
| College, graduation year | Hidden | Optional |
| GitHub URL | Hidden | Optional |

Limits: name 2 to 80 characters, message 20 to 2000, email in valid format, URLs on `https://github.com/` only.

### Module 3: Admin dashboard

| ID | Priority | Feature | Acceptance criteria |
|---|---|---|---|
| F3.1 | P0 | Login and logout | Wrong credentials give one generic error; attempts are rate limited |
| F3.2 | P0 | Enquiry list | Newest first, 20 per page |
| F3.3 | P0 | Enquiry details | All submitted fields |
| F3.4 | P0 | Update status | Saved and reflected on the tracking page |
| F3.5 | P0 | Public note | Required when status becomes Overview ready |
| F3.6 | P1 | Search and filter | By name, email or ID; filter by audience and status |
| F3.7 | P1 | Internal notes | Never returned by public APIs |

### Module 4: Quality

| ID | Priority | Requirement | Target |
|---|---|---|---|
| F4.1 | P0 | Accessibility | Keyboard usable, labelled fields, visible focus, AA contrast, reduced motion |
| F4.2 | P0 | SEO | Unique title, description, canonical and Open Graph tags; `/admin` and `/track` set to `noindex` |
| F4.3 | P0 | Responsive | No horizontal scroll at 375 px |
| F4.4 | P1 | Performance | Aim for Lighthouse 90+ on mobile |
| F4.5 | P0 | Lighthouse report | Same device and settings, median of 3 runs |

## 4. UI theme

These tokens come from another candidate's public audit of cynbit.in. **Check them in browser DevTools on the official site before use.**

| Token | Value | Use |
|---|---|---|
| `--surface` | `#f7fafa` | Page background |
| `--surface-low` | `#f1f4f4` | Alternate sections |
| `--card` | `#ffffff` | Cards and inputs |
| `--ink` | `#181c1d` | Text |
| `--primary` | `#006067` | Buttons and links |
| `--primary-hover` | `#007b83` | Hover |
| `--accent` | `#774e00` | Gold text |
| `--accent-soft` | `#ffddb3` | Gold badges |
| `--outline` | `#bdc9ca` | Decorative borders |

- **Fonts:** Plus Jakarta Sans for headings, Manrope for body, loaded with `next/font`.
- **Shapes:** pill buttons, cards with 16 to 24 px radius, soft teal-tinted shadows.
- **Header:** sticky, lightly translucent.
- **Content:** write your own copy. Ask Cynbit before reusing its logo in a public demo, or use a text wordmark.

## 5. Pages

| Route | Access | Content |
|---|---|---|
| `/` | Public | Selection and both paths |
| `/enquiry?for=business\|student` | Public | Conditional form and success state |
| `/track` | Public | ID lookup and progress bar |
| `/admin/login` | Public | Login |
| `/admin` | Admin | List, search, filters |
| `/admin/enquiries/[id]` | Admin | Details, status, notes |

Every data screen needs loading, empty, error and success states.

## 6. Architecture

**Stack:** Next.js (App Router), TypeScript, Tailwind CSS, Zod, Prisma, PostgreSQL on Neon or Supabase, `jose` for sessions, `bcryptjs`, Nodemailer, Vercel.

```mermaid
flowchart LR
    V[Visitor] --> UI[Next.js pages]
    A[Admin] --> UI
    UI --> API[Route handlers]
    API --> VAL[Zod validation]
    VAL --> RL[Rate limit and honeypot]
    RL --> SVC[Service layer]
    API --> AUTH[Session check for admin routes]
    AUTH --> SVC
    SVC --> ORM[Prisma]
    ORM --> DB[(PostgreSQL)]
    SVC --> MAIL[Gmail SMTP]
```

Route handlers stay thin. Business rules live in `src/server`, which the browser never imports.

## 7. Flow diagrams

### 7.1 Visitor journey

```mermaid
flowchart TD
    S([Open site]) --> P{Saved choice?}
    P -- No --> C{Choose audience}
    P -- Yes --> H[Show that path]
    C -- Business --> B[Business content]
    C -- Student --> T[Student content]
    H --> F[Enquiry form]
    B --> F
    T --> F
    F --> V{Valid?}
    V -- No --> E[Show errors]
    E --> F
    V -- Yes --> R[Reference ID]
    R --> K[Track status]
```

### 7.2 Enquiry submission

```mermaid
sequenceDiagram
    participant U as Visitor
    participant W as Web page
    participant API as API
    participant DB as Database
    participant M as Email
    U->>W: Submit form
    W->>API: POST /api/enquiries
    API->>DB: Count request for hashed IP
    alt Limit exceeded
        API-->>W: 429 try later
    else Invalid data
        API-->>W: 400 field errors
    else Valid
        API->>DB: Insert enquiry and reference ID
        API-->>W: 201 reference ID
        API->>M: Send confirmation after response
    end
```

Use `after()` from `next/server` for the email, so Vercel does not stop it early.

### 7.3 Admin status update

```mermaid
sequenceDiagram
    participant A as Admin
    participant API as API
    participant DB as Database
    A->>API: POST /api/admin/login
    API-->>A: Set httpOnly session cookie
    A->>API: PATCH /api/admin/enquiries/id
    API->>API: Verify session and input
    API->>DB: Update status and public note
    API-->>A: Updated enquiry
```

### 7.4 Status lifecycle

```mermaid
stateDiagram-v2
    [*] --> NEW
    NEW --> UNDER_REVIEW
    UNDER_REVIEW --> WAITING_INFO
    WAITING_INFO --> UNDER_REVIEW
    UNDER_REVIEW --> OVERVIEW_READY
    OVERVIEW_READY --> CLOSED
    NEW --> CLOSED
    UNDER_REVIEW --> CLOSED
    WAITING_INFO --> CLOSED
```

| Internal status | Public display |
|---|---|
| NEW | Received |
| UNDER_REVIEW | Under review |
| WAITING_INFO | Under review, with a public note |
| OVERVIEW_READY | Overview ready |
| CLOSED | Closed |

## 8. Data model

```mermaid
erDiagram
    ENQUIRY ||--o{ NOTE : has
    ENQUIRY {
        uuid id PK
        string referenceId UK
        enum audience
        string name
        string email
        string message
        json details
        enum status
        string publicNote
        datetime createdAt
        datetime updatedAt
    }
    NOTE {
        uuid id PK
        uuid enquiryId FK
        string body
        datetime createdAt
    }
    RATE_LIMIT {
        string key PK
        int count
        datetime resetAt
    }
```

- `details` holds the audience-specific fields.
- Index `status`, `audience` and `createdAt`.
- `key` is the action plus an HMAC of the IP. Update the count in one atomic upsert.

## 9. API

| Method and path | Auth | Request | Success | Errors |
|---|---|---|---|---|
| `POST /api/enquiries` | No | Form fields | 201 `{referenceId}` | 400, 429 |
| `POST /api/track` | No | `{referenceId}` | 200 `{status, updatedAt, publicNote}` | 404, 429 |
| `POST /api/admin/login` | No | `{email, password}` | 200 and cookie | 401, 429 |
| `POST /api/admin/logout` | Yes | None | 204 | 401 |
| `GET /api/admin/enquiries` | Yes | `q, audience, status, page` | 200 list | 401 |
| `GET /api/admin/enquiries/:id` | Yes | None | 200 details and notes | 401, 404 |
| `PATCH /api/admin/enquiries/:id` | Yes | `{status, publicNote}` | 200 | 400, 401, 404 |
| `POST /api/admin/enquiries/:id/notes` | Yes | `{body}` | 201 | 400, 401, 404 |

Error format: `{ "error": { "code": "VALIDATION", "message": "...", "fields": {} } }`

Rate limits: 5 enquiries, 20 lookups and 5 login attempts per IP per 15 minutes.

## 10. Security and privacy

- Reference ID: `CYB-` plus 12 random characters from `crypto.randomBytes`, using an alphabet without I, L, O and U.
- Tracking uses `POST`, so IDs stay out of URL logs.
- Session: signed, `httpOnly`, `Secure`, `SameSite=Strict`, expires in 8 hours.
- Check the session inside every admin handler and page, not only in `proxy.ts`.
- For state-changing requests, verify the `Origin` header.
- Escape user text in emails and never log personal data.
- Show a short privacy notice and use dummy data in the demo.

## 11. Project structure

```text
src/
  app/
    page.tsx
    enquiry/page.tsx
    track/page.tsx
    admin/login/page.tsx
    admin/(protected)/page.tsx
    admin/(protected)/enquiries/[id]/page.tsx
    api/enquiries/route.ts
    api/track/route.ts
    api/admin/...
  components/   ui, home, enquiry, track, admin
  server/       db, auth, enquiries, rateLimit, mail
  lib/          schemas, constants
prisma/schema.prisma
tests/
.env.example
```

## 12. Environment variables

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Pooled database connection |
| `DIRECT_URL` | Direct connection for migrations |
| `SESSION_SECRET` | Random value, 32 bytes or more |
| `IP_HASH_SECRET` | Secret for hashing IPs |
| `ADMIN_EMAIL` | Admin login |
| `ADMIN_PASSWORD_HASH` | bcrypt hash; escape each `$` as `\$` in `.env` files |
| `SMTP_USER`, `SMTP_APP_PASSWORD` | Gmail sending |
| `APP_URL` | Live site address |

## 13. Testing

- [ ] Both audiences can submit and receive an ID.
- [ ] Invalid input is rejected by the API, not only the browser.
- [ ] Filled honeypot saves nothing.
- [ ] Sixth quick submission returns 429.
- [ ] Unknown ID returns a clear "not found".
- [ ] Admin APIs return 401 without a session.
- [ ] Status change appears on `/track`.
- [ ] Tracking response contains no name, email or internal note.
- [ ] Full flow works by keyboard and at 375 px.

## 14. Milestones

| Order | Work | Suggested commit |
|---|---|---|
| 1 | Setup, theme, database | `chore: set up project and schema` |
| 2 | Form and submission API | `feat: add enquiry submission` |
| 3 | Tracking; first deployment | `feat: add status tracking` |
| 4 | Admin login and status updates | `feat: add admin dashboard` |
| 5 | Split home page | `feat: add audience paths` |
| 6 | P1 items | `feat: add search, notes and email` |
| 7 | Quality, Lighthouse, report | `fix: improve accessibility and SEO` |

If time runs short, cut F2.5, then F3.7, F3.6 and F1.3.

## 15. Deliverables

- [ ] Public GitHub repository with README and `.env.example`
- [ ] Live URL
- [ ] Technical report: problem, stack choices, implementation, results, limitations
- [ ] Demo admin access, shared privately in the submission notes, if the portal allows it
- [ ] Links submitted through the candidate portal

**Lighthouse note:** the official home page and this prototype have different content, so present the comparison as indicative.
