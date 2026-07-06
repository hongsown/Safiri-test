# Shipment Compliance Automation — Design

Source spec: `se-safiri-take_home_1.pdf` (Safiri AI Software Engineering Take-Home).

## Goal

Backend workflow for shipment document ingestion, validation, readiness reporting, and
auditability, with a small dashboard frontend.

## Architecture

Monorepo:

- `/server` — NestJS + TypeORM + PostgreSQL. Modules: `Shipments`, `Documents`,
  `Validation`, `AuditLog`.
- `/web` — React + Vite dashboard (single list/detail view, no router library).
- `docker-compose.yml` — Postgres for local dev/review.

Rationale: NestJS's module/controller/service/DI structure maps directly onto the
required workflow steps and keeps each concern (ingestion, validation, reporting,
audit) independently testable. Postgres over SQLite for a more production-representative
persistence layer; Docker Compose keeps reviewer setup to one command.

## API

```
POST   /shipments                    create shipment
GET    /shipments                    list shipments (for dashboard)
GET    /shipments/:id                fetch shipment
POST   /shipments/:id/documents      ingest mock document data (JSON)
POST   /shipments/:id/validate       run validation engine, persist issues
GET    /shipments/:id/issues         current validation issues
GET    /shipments/:id/readiness-report   computed live, logs an audit event
GET    /shipments/:id/audit-log      full audit history for shipment
PATCH  /shipments/:id/status         manual status override (ops action)
PATCH  /shipments/:id                apply field update (e.g. after reviewing a document)
```

All requests may send `X-Actor` header (name/id) for audit attribution; defaults to
`"system"` if absent. No auth/RBAC in this take-home (listed as an out-of-scope bonus).

Standard error shape: `{ statusCode, message, error }` (Nest default `HttpException`
shape). Duplicate `shipmentReference` on create → `409 Conflict`. Not-found shipment →
`404`. Validation of request bodies via Nest `ValidationPipe` + DTOs → `400` with field
errors.

## Data model (TypeORM entities)

**Shipment**
- `id` (uuid, pk)
- `shipmentReference` (string, unique)
- `exporter`, `importer` (string)
- `invoiceNumber` (string)
- `invoiceValue` (decimal), `currency` (string, ISO 4217 code)
- `goodsDescription` (string)
- `hsCode` (string)
- `countryOfOrigin` (string, ISO 3166 alpha-2)
- `grossWeightKg`, `netWeightKg` (decimal)
- `numberOfPackages` (int)
- `containerNumber` (string)
- `billOfLadingNumber` (string)
- `packagingType` (string)
- `ispm15Certified` (boolean, nullable)
- `arrivalDate` (date)
- `status` (enum: `DRAFT`, `PENDING_VALIDATION`, `READY_FOR_REVIEW`, `BLOCKED`,
  `APPROVED`, `ON_HOLD`)
- `createdAt`, `updatedAt`

Status transitions: `DRAFT` on create → `PENDING_VALIDATION` once a document is
ingested → on `POST /validate`, auto-set to `BLOCKED` if any CRITICAL/HIGH issue
exists, else `READY_FOR_REVIEW`. `APPROVED`/`ON_HOLD` only reachable via manual
`PATCH /status` (ops decision, not automated).

**Document**
- `id` (uuid, pk), `shipmentId` (fk)
- `rawPayload` (jsonb) — as ingested, untouched
- `parsedFields` (jsonb) — mapped subset of shipment-shaped fields
- `createdAt`

Documents are snapshots only — ingesting a document never auto-writes shipment
fields. A human/ops action applies a reviewed value via `PATCH /shipments/:id`,
which fires `FIELD_UPDATED`. This is what makes the "document vs shipment mismatch"
validation rule meaningful instead of vacuous.

**ValidationIssue**
- `id` (uuid, pk), `shipmentId` (fk)
- `issueType` (string), `severity` (enum: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`)
- `field` (string), `explanation` (string), `suggestedAction` (string)
- `createdAt`

Each `POST /validate` deletes the shipment's prior issue rows and inserts the fresh
set — issues represent current state, not history. History of validation runs is in
the audit log.

**AuditLogEntry**
- `id` (uuid, pk), `shipmentId` (fk)
- `timestamp`
- `action` (enum: `SHIPMENT_CREATED`, `DOCUMENT_INGESTED`, `FIELD_UPDATED`,
  `VALIDATION_RUN`, `READINESS_REPORT_GENERATED`, `STATUS_CHANGED`)
- `actor` (string, from `X-Actor` header, default `"system"`)
- `details` (jsonb — free-form per action, e.g. issue count, changed field diff)

## Validation engine

`ValidationRule = (shipment, latestDocument) => ValidationIssue[]`. Rules are a flat
array run by `ValidationService`; adding a rule means adding one function, no engine
change required.

| Rule | Severity | Notes / assumption |
|---|---|---|
| Missing required field (generic) | HIGH | required = all spec fields except `ispm15Certified` |
| Missing country of origin | CRITICAL | customs cannot process without it |
| Missing Bill of Lading number | CRITICAL | blocks cargo release |
| Missing/invalid invoice value | CRITICAL | value missing, ≤0 |
| Invoice value > $10,000,000 | MEDIUM ("suspicious") | arbitrary threshold, documented assumption, tune per commodity in production |
| Invalid HS code format | HIGH | regex `^\d{4}(\.\d{2}){0,2}$` — format only, not real WCO classification lookup |
| Gross weight < net weight | CRITICAL | physically impossible |
| Invalid container number format | MEDIUM | ISO 6346: 4 letters + 7 digits + check digit, check-digit computed and verified |
| Wooden packaging present, `ispm15Certified` not `true` | HIGH | matches `packagingType` containing "wood" (case-insensitive) |
| Arrival date more than 14 days in the past | HIGH | "review window" — arbitrary, documented assumption |
| Duplicate shipment reference | — | enforced as DB unique constraint + `409` at creation, not a post-hoc validation issue (a shipment can't exist with a colliding reference to begin with) |
| Document field ≠ current shipment field | MEDIUM | one issue per mismatched field, only against the most recently ingested document |

`humanReviewRequired = any issue with severity CRITICAL or HIGH`. Report splits
issues into **critical blockers** (CRITICAL/HIGH) and **warnings** (MEDIUM/LOW).

## Readiness report

Computed live on each `GET /readiness-report` from current shipment + current issue
set (not persisted as its own table — it's derived data). Each GET fires a
`READINESS_REPORT_GENERATED` audit event with a summary in `details`. Report shape:

```json
{
  "shipmentSummary": { "...": "core shipment fields" },
  "status": "BLOCKED",
  "issueCount": 4,
  "criticalBlockers": [ /* ValidationIssue[] */ ],
  "warnings": [ /* ValidationIssue[] */ ],
  "suggestedNextActions": ["..."],
  "humanReviewRequired": true
}
```

## Frontend (React + Vite)

Single dashboard: shipment list → detail view with fields, "ingest document" form
(paste JSON), "run validation" button, severity-colored issues list, readiness
report panel, audit log timeline. No client-side routing library — plain state-based
view switching is enough for this scope.

## Tests

Vitest (unit) + Nest's supertest-based e2e harness (API level):

- One clean-case + one triggering-case unit test per validation rule.
- API tests: create shipment; duplicate reference → 409; ingest document; validate →
  issues persisted and status transitions correctly; readiness report reflects
  issues; audit log grows on each action; not-found → 404.

## Public data sources (documented, not live-integrated)

- **ISO 3166 / ISO 4217** — small mocked lookup tables bundled in `/server`, used to
  validate `countryOfOrigin` and `currency`. Static snapshot; refresh manually when
  ISO publishes updates (infrequent). License: public domain reference lists.
- **WCO Harmonized System** — named as the production source of truth for real HS
  classification (vs. this take-home's format-only regex check). WCO revises the
  nomenclature on a ~5-year cycle; a production integration would cache the current
  edition and diff on each revision, not call live per-request.
- **UN Comtrade / WITS / USITC HTS** — named as candidate production enrichment
  sources for commodity-country plausibility checks and US-bound tariff detail, out
  of scope for this take-home.
- README will restate: no live external calls in this submission; nothing here is
  legal/customs advice.

## Out of scope (bonus features not built)

AI-assisted HS code suggestion, mock external trade API, RBAC, CSV bulk import —
noted as future work in README.
