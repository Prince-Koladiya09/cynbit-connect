# Cynbit Connect

A full-stack enquiry application for businesses and students. Visitors can submit their requirements, track progress, and request a consultation. Administrators can manage enquiries, respond to visitors, and review activity.

## Live application

### [Open Cynbit Connect](https://cynbit-connect.vercel.app)

| Quick links | What you can do |
| --- | --- |
| [Start an enquiry](https://cynbit-connect.vercel.app/enquiry) | Submit business or student requirements |
| [Track an enquiry](https://cynbit-connect.vercel.app/track) | View updates using your reference and private key |
| [Admin sign-in](https://cynbit-connect.vercel.app/admin/login) | Access the staff dashboard |

The live app runs on Vercel with a Neon PostgreSQL database.

### Local test administrator

For an isolated local test database, configure the following temporary credentials:

| Field | Test value |
| --- | --- |
| Email | `admin@example.test` |
| Password | `test-admin-password` |

Set `ADMIN_EMAIL=admin@example.test` in your local `.env`. Generate `ADMIN_PASSWORD_HASH` from the test password using the command below, then store the hash as described in the local setup instructions.

```powershell
node -e "console.log(require('bcryptjs').hashSync('test-admin-password',12))"
```

These credentials are intended for local testing with fictional data. The live deployment uses its own administrator credentials.

## Run locally

**Local address** — [http://localhost:3100](http://localhost:3100)

This address works when Cynbit Connect is running on your computer. Port 3100 is used by both the development server and Docker Compose. Run one at a time.

### Option 1 — Node.js and PostgreSQL

1. Install Node.js 22 and PostgreSQL, then open PowerShell in the project folder.
2. Install dependencies and create a local environment file.

   ```powershell
   npm ci
   Copy-Item .env.example .env
   ```

3. Create a PostgreSQL database and update `.env`. Set `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` and `IP_HASH_SECRET`. Keep `APP_URL=http://localhost:3100` and `COOKIE_SECURE=false`.
4. Generate an admin password hash and two separate random secrets.

   ```powershell
   node -e "console.log(require('bcryptjs').hashSync('choose-your-own-long-password',12))"
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Store the bcrypt hash in single quotes in `.env` and escape each dollar sign as backslash-dollar for Next.js. Alternatively, set the literal hash as the PowerShell process variable `$env:ADMIN_PASSWORD_HASH`. Never commit your password or secrets.

5. Apply the database migration and start the app.

   ```powershell
   npm run db:migrate
   npm run dev
   ```

6. Open [http://localhost:3100](http://localhost:3100). The admin page is at [http://localhost:3100/admin/login](http://localhost:3100/admin/login), and tracking is at [http://localhost:3100/track](http://localhost:3100/track).

If port 3100 is already occupied, stop the process using it or choose another port with `npm run dev -- -p 3102`. Set `APP_URL=http://localhost:3102` to match.

### Option 2 — Docker Compose

1. Install Docker Desktop and copy `.env.example` to `.env`.
2. Set `POSTGRES_PASSWORD`, the admin credentials and the two secrets. Use a URL-safe database password, `APP_URL=http://localhost:3100`, and `COOKIE_SECURE=false`. For Compose, put the literal bcrypt hash in single quotes without escaping its dollar signs.
3. Start the services.

   ```powershell
   docker compose up --build
   ```

4. Open [http://localhost:3100](http://localhost:3100). Stop the services with `docker compose down`. The database volume is retained.

## Features

- **Guided enquiries** for businesses and students, with category selection, validation, review and a private tracking key.
- **Enquiry tracking** with status history, visitor messages and consultation requests.
- **Admin workspace** with search, filters, status updates, follow-ups, internal notes and CSV export.
- **Reporting** with database-derived trends, status counts and response metrics.
- **Optional integrations** for SMTP notifications and AI summaries. A local summary is available without an AI key.

The current live deployment does not have SMTP configured, so email notifications remain pending.

## Technology

| Area | Tools |
| --- | --- |
| Application | Next.js 15, React 19, TypeScript, Tailwind CSS |
| Data | PostgreSQL, Prisma |
| Validation and authentication | Zod, bcryptjs, jose |
| Reporting and integrations | Recharts, Nodemailer, optional OpenAI API |
| Tests and delivery | Vitest, Playwright, Docker Compose, GitHub Actions |

## Tests

Run the following commands from the project folder.

```powershell
npm run typecheck
npm test
npm run build
```

Integration and end-to-end tests create enquiries. Use a separate test database and test administrator account, then start the app before running them. Set `TEST_BASE_URL=http://localhost:3100` for the local development server.

```powershell
$env:TEST_BASE_URL = 'http://localhost:3100'
npm run test:integration
npx playwright install chromium
npm run test:e2e
```

The GitHub Actions workflow uses its own isolated database. See [validation results](docs/VALIDATION.md) for measured results and limitations.

## Documentation

- [Technical report and diagrams](docs/TECHNICAL_REPORT.md)
- [Validation record and UI audit](docs/VALIDATION.md)
- [Original project requirements](docs/ORIGINAL_PRD.md)

## Deployment

The GitHub repository is connected to Vercel. A successful deployment from `main` updates the live application. Configure `DATABASE_URL`, admin credentials, session and IP hashing secrets, `APP_URL`, and secure cookies in the hosting environment. Apply database migrations before releasing schema changes.

SMTP and AI provider credentials are optional and must be configured separately. The appointment feature stores requests in the application and requires administrator confirmation. It does not create an external calendar event.

## Project structure

```text
src/app/          Pages and API routes
src/components/   Homepage, forms, tracking and admin UI
src/lib/          Shared categories, transitions and validation
src/server/       Database, authentication and notifications
prisma/           Database schema and migration
public/           Brand assets, fonts and styles
tests/            Unit, integration, browser and UI audits
docs/             Requirements, technical report and validation
```

**Author** — Prince Koladiya, Full Stack Developer Intern assessment

The homepage uses a captured public design and locally stored assets with the candidate's stated permission. This standalone assessment uses its own database and is independent of Cynbit's production systems.
