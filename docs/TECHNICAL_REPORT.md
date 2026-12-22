# Technical report — Cynbit Connect
Author: Prince Koladiya

## Problem
The live website has several business and student entry points, but its general contact experience does not visibly preserve the full visitor context or provide a public mechanism to follow an enquiry. A read-only browser review confirmed the public contact form and the separately paid BitElevate enrollment flow; this does not establish what exists inside Cynbit's private backend.

## Proposed improvement
Preserve the homepage design and extend the enquiry journey from initial interest through review, follow-up, customer communication and a confirmed consultation. Business and student enquiries are handled by appropriate schemas and route-specific categories. Official enrollment remains at Cynbit.

## Technical choices
Next.js App Router gives rendering, API handlers and protected pages in one deployable application. PostgreSQL and Prisma provide real persisted data, unique constraints, migrations, transactional status history and searchable enquiry records. Zod validates at both ends. The private tracking key protects updates from casual reference-ID exposure; administrator sessions use signed, expiring cookies and database revocation. Nodemailer uses an outbox so failed delivery does not discard enquiries. Recharts includes actual database-derived analytics without invented metrics.

## Evaluation
The meaningful outcome is a complete, testable enquiry lifecycle, with privacy separation between public and admin responses. See VALIDATION.md for measured verification. Conversion, customer satisfaction and production performance require field data after authorized integration; no invented uplift is reported.

## Future production integration
Cynbit would need to connect the new routes to its owned codebase/hosting and agree on API contracts, branding, retention, administrator identity, mail credentials and business calendar policies. This standalone implementation owns its own records and does not alter the original site.
