# RideAssign

RideAssign is a mobile-first event transportation coordinator. An organizer
creates a temporary event, collects drivers and passengers, automatically
generates capacity-safe ride groups, makes simple adjustments, and shares the
plan. No organizer account or external maps key is required for the MVP.

Spreadsheet import is intentionally excluded from this first release. The
ingestion boundary is ready for future Google Sheets, Excel, and CSV adapters
without duplicating participant validation or persistence.

## MVP scope

- Temporary event creation with private organizer and registration links
- Manual participant entry and private public registration
- Participant search, filters, editing, confirmation, cancellation, duplication,
  deletion, and geocoding retry
- Mock geocoding by default, with a Google Geocoding provider when configured
- Deterministic location, capacity, departure-time, detour, and lock-aware ride
  assignment
- Manual move, assign, remove, pickup-order, lock, and regenerate controls
- Mobile ride cards, route links, messages, native sharing, clipboard fallback,
  and printable assignment view
- Server-side event expiration, registration deadlines, token rotation, cleanup,
  and permanent cascading deletion

## Technology

Next.js App Router, strict TypeScript, React, Tailwind CSS, server actions, Zod,
Prisma, SQLite for local development, and Vitest. The schema can move to
PostgreSQL by changing Prisma's datasource provider and generating a migration.

## Project structure

```text
prisma/
  migrations/                 SQLite migration
  schema.prisma               relational data model
  seed.ts                     fictional event and 24 participants
scripts/
  cleanup-expired-events.ts
src/
  app/                        pages and validated server actions
  components/                 accessible reusable UI
  lib/
    assignment-engine/        pure deterministic assignment module
    geocoding/                Google and mock providers
    participant-ingestion/    adapters, normalization, persistence
    access-policy.ts          pure token/expiration policy
    tokens.ts                 secure token generation and hashing
```

## Local setup

Requires Node.js 20.9 or newer.

```bash
npm install
copy .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

On macOS/Linux, use `cp .env.example .env`. Open
`http://localhost:3000`. Set `NEXT_PUBLIC_APP_URL` when the application is
served from another origin so copied links use that origin.

The seed uses `SEED_ORGANIZER_TOKEN` and `SEED_PARTICIPANT_TOKEN` when provided.
Set both before seeding if you want known local seed links. Raw access tokens are
never written to application logs.

## Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Prisma connection; use `file:./dev.db` locally |
| `GOOGLE_MAPS_API_KEY` | Optional, server-only geocoding key |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | Reserved for a future interactive map |
| `USE_MOCK_MAPS` | `true` runs without external map services |
| `EVENT_TOKEN_SECRET` | At least 32 random characters; salts token hashes |
| `DEFAULT_EVENT_RETENTION_DAYS` | Days after the event date before expiration |
| `NEXT_PUBLIC_APP_URL` | Optional canonical application origin |

Generate a production secret with a cryptographically secure password manager
or `openssl rand -base64 48`. Never commit `.env`.

## Database and maintenance

```bash
npm run db:migrate
npm run db:seed
npm run cleanup:expired-events
```

The checked-in SQLite migration includes foreign keys, uniqueness constraints,
indexes, and cascading deletion. Events default to expiring seven days after
their event date. Access checks reject expired events immediately, so physical
cleanup is storage maintenance—not a security boundary. Schedule
`cleanup:expired-events` with the production platform's job runner.

## Access model

Creating an event generates independent 256-bit random organizer and participant
tokens. Only salted SHA-256 token hashes are stored. The organizer capability can
manage one event; the registration capability can only submit to one enabled,
unexpired event and can never list participants. Tokens also have their own
expiration and revocation timestamps. Rotating registration revokes every prior
registration token. The raw organizer link cannot be recovered, so the creation
screen warns organizers to save it. A future account can own events without
changing the capability-token authorization boundary.

Public registration is limited to five submissions per token per minute in one
application process. Production multi-instance deployments should replace this
MVP limiter with a shared Redis or platform rate limiter.

## Assignment algorithm

The pure assignment engine:

1. Sorts input by stable participant ID and rejects canceled, unconfirmed, and
   ungeocoded participants.
2. Separates confirmed drivers and passengers, then deterministically promotes
   the largest eligible `either` vehicles if capacity is short.
3. Restores capacity-valid locked assignments.
4. Orders difficult passengers by distance to their nearest driver.
5. Scores every capacity-valid driver using the least additional route distance
   for inserting that pickup, with optional departure compatibility, maximum
   detour, and vehicle-fill preference.
6. Selects the lowest score with participant ID as a stable tie-breaker.
7. Emits pickup order, approximate Haversine distance, explanations, utilization,
   and an explicit unassigned reason.

Vehicle capacity always means total people including the driver. Available
passenger seats are `vehicleCapacity - 1`. No random choices are made. Haversine
distances and duration estimates are clearly approximate.

## Participant ingestion

`NormalizedParticipantInput` and `ParticipantInputAdapter<TInput>` isolate input
sources from shared normalization, validation, geocoding, and persistence. The
manual and registration adapters are real MVP implementations. Source and
`sourceRowId` fields support idempotent future imports.

### Future Google Sheets flow

Accept a Sheets URL, authorize the Google Sheets API server-side, list sheet
tabs, read rows, let the organizer map columns, adapt rows to normalized inputs,
preview values and validation errors, then persist only confirmed valid rows.

### Future Excel flow

Accept an `.xlsx` upload using size/type limits and malware scanning, parse it in
an isolated server worker, let the organizer select a worksheet and map columns,
preview normalized rows and errors, then import valid rows through the same save
service.

### Future CSV flow

Add an encoding/delimiter-aware parser and the same column mapping and preview
experience. CSV is not implemented in this MVP.

## Privacy and security

- Zod validates server inputs and text is normalized before storage.
- API keys remain server-side; full participant addresses and tokens are not logged.
- Every query is scoped to the event resolved from its token.
- Public registration never returns participant records.
- Token, event, deadline, registration, status, and expiration checks run server-side.
- Event deletion cascades through contacts, addresses, tokens, and assignments.
- Mock maps are for development estimates and are not real address verification.

Capability links may appear in browser history, messaging systems, and proxy
metadata. Use HTTPS in production, set a strict referrer policy at the hosting
edge, and rotate a registration link if exposed.

## Accessibility and responsive design

The interface starts at 320 px, uses 44 px minimum controls, labeled mobile input
types, semantic cards and lists, keyboard-visible focus, screen-reader status
messages, expandable `<details>` ride groups, safe-area-aware fixed actions,
reduced-motion support, and print styles. Mobile navigation stays at the bottom;
at 768 px it becomes compact inline navigation. Verify at 320, 375, 390, 430,
768, and 1024 px in browser responsive mode.

## Quality commands

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Unit tests cover normalization, manual and registration validation, organizer and
participant authorization separation, expired access, Haversine validation,
capacity, duplicate prevention, multiple drivers, insufficient seats, detour
limits, locked rides, `either` promotion, determinism, and unassigned reasons.

## Current limitations

- SQLite is configured for the local MVP; use PostgreSQL and shared rate limiting
  for multi-instance production.
- Mock geocoding generates deterministic development coordinates rather than
  validating a real address.
- Route duration is a simple estimate and route links defer navigation to Google
  Maps; there is no embedded map.
- Assignment editing uses controls rather than drag-and-drop.
- Public participant self-service editing and full organizer accounts are future
  work.
- Google Sheets, Excel, and CSV imports are deliberately not implemented.

## Future authentication

Introduce `User`, `Organization`, and event-membership models, then link existing
events to owners. Keep organizer capabilities for account recovery and
accountless sharing, allow revocation from an authenticated dashboard, and add
audit events without recording raw tokens or participant addresses.
