# Validation record — 22 December 2026

Tests executed in the development workspace against the production Next.js build and an isolated, real PostgreSQL database. Test data was fictional; no real customer submissions were made.

| Check | Result |
|---|---|
| Dependency install and Prisma client generation | Passed |
| TypeScript validation | Passed |
| Vitest | 3 tests passed |
| Next.js production compilation | Passed |
| Prisma migration on a fresh PostgreSQL instance | Passed |
| API integration suite | Passed: validation, duplicate prevention, both audiences, tracking, admin authentication and revocation, status history, private notes, messaging, appointment confirmation, summary, analytics, CSV |
| Playwright end-to-end | 2 journeys passed: business enquiry through resolution, and student flow with draft recovery and mobile navigation |
| Local SMTP transport | 7 messages successfully accepted by a local test SMTP server; database marked them sent |
| Homepage layout | Desktop original eight main sections present, 96px Plus Jakarta Sans hero heading; mobile viewport 375px, scroll width 375px |
| Docker runtime | Not executed in this workspace; image build is included in CI |
| Hosted SMTP / external AI | Not exercised with real provider credentials |
| Lighthouse and WCAG conformance | Not formally measured; no score or certification claimed |

## Screenshots

Screenshots captured from the running local application with Playwright.

![Desktop homepage](screenshots/home-desktop.png)

![Mobile homepage](screenshots/home-mobile.png)

![Mobile enquiry](screenshots/enquiry-mobile.png)

## Reproduction boundaries

The homepage is based on a public rendered snapshot of Cynbit's site, not its private source. The original visible sections, fonts, logo, CSS and content are preserved; reveal effects and rotating decorative effects are rendered in stable states rather than reproducing every original animation or proprietary script. The original non-home pages and newsletter link navigate to Cynbit's official site. The prototype's enhanced enquiry, tracking and admin functionality are local and database-backed. No Cynbit production data, mail credentials or private API integration is included. 
