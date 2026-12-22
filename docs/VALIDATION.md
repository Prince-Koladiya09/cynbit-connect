# Validation record — 22 December 2026

This record covers the local audit of the current standalone Cynbit Connect application. Tests used fictional records in a dedicated PostgreSQL database and a local Next.js production build. Chrome 159.0.8154.108, Lighthouse 13.9.1, axe-core/playwright 4.14.1 and Node 24.15.0 were used. Lighthouse runs were single samples, so results are directional rather than a statistical benchmark.

## Functional verification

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

## Lighthouse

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

## Accessibility

Axe was run at 390 px with WCAG 2 A/AA, 2.1 A/AA and 2.2 AA tags. It reported four rule violations on the homepage, affecting 45 contrast targets, one link in text, two list structures and nine list items. Each was reported with serious impact. The enquiry requirements and contact steps, tracking, login, dashboard and enquiry detail had no automated violations in the states scanned. The homepage and dashboard each had one rule needing manual review. The [browser audit JSON](test-results/ui-audit/browser-audit.json) contains selectors and rule links.

Automated results do not establish WCAG conformance. Screen reader testing, contrast review in context, keyboard coverage beyond the sampled actions, and testing with people remain outstanding.

## React component profiling

A development-mode DevTools hook captured 4 Home commits with a maximum observed duration of 6 ms, 56 Wizard commits with a maximum of 17.8 ms, 6 Login commits with a maximum of 3 ms, 8 Dashboard commits with a maximum of 55.1 ms, and 5 Detail commits with a maximum of 8.6 ms. These are individual local observed React render durations, include profiling overhead and are not production benchmarks. [Samples](test-results/ui-audit/react-profile.json) and the [summary](test-results/ui-audit/react-profile.txt) are preserved.

## Reproduction

The application tests use `npm run typecheck`, `npm test`, `npm run test:integration` and `npm run test:e2e`. Integration and end-to-end tests create enquiries and require an isolated migrated database, test admin credentials and a running server. They must not target real customer data.

For the extra audits, install Lighthouse 13.9.1 and @axe-core/playwright 4.14.1 into `node_modules/.cache/cynbit-audit-tools` using `npm install --prefix node_modules/.cache/cynbit-audit-tools --no-save --package-lock=false lighthouse@13.9.1 @axe-core/playwright@4.14.1`. Set `TEST_BASE_URL`, `PLAYWRIGHT_CHROMIUM_EXECUTABLE`, `ADMIN_EMAIL` and `TEST_ADMIN_PASSWORD`, then run `node tests/audit-ui.mjs` and `node tests/audit-lighthouse.mjs`. These write into the audit directory. Run `tests/audit-react.mjs` against a separate development server via `PROFILE_BASE_URL`, then rebuild the production app before further production audits. Profiling may require troubleshooting the admin test session.

## Boundaries

No representative participant usability study, real-user metrics, screen-reader audit, hosted SMTP or external AI provider check was performed in this run. Historical SMTP and screenshot claims in older material are not evidence for this run. No production security review or accessibility certification is claimed.

