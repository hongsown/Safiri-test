# Architecture Note

## Overview

Single NestJS application (`/server`) backed by PostgreSQL via TypeORM, plus a
small React+Vite dashboard (`/web`) that consumes the REST API. `ShipmentsModule`
is the composition root: its controller exposes every `/shipments/*` route, and it
imports `DocumentsModule`, `ValidationModule`, `ReadinessReportModule`, and
`AuditLogModule` — each of those is a focused, independently unit-testable module
that owns one entity and one responsibility.

## Data model

- **Shipment** — the core record from the spec's field list, plus a `status`
  lifecycle (`DRAFT` → `PENDING_VALIDATION` → `READY_FOR_REVIEW` | `BLOCKED`, with
  manual `APPROVED`/`ON_HOLD` overrides). Almost every field is nullable: a shipment
  can be created with just a reference and filled in progressively via document
  ingestion and field updates, mirroring how real shipment data arrives.
- **Document** — an immutable snapshot of each ingested payload (`rawPayload`) plus
  its mapped subset (`parsedFields`). Ingesting a document never overwrites the
  shipment directly — an operator reviews it and applies values via
  `PATCH /shipments/:id`. This is what makes the "document vs. shipment mismatch"
  validation rule meaningful instead of vacuous.
- **ValidationIssue** — the output of the validation engine. Each `POST /validate`
  replaces the shipment's issue set; issues represent current state, not history.
- **AuditLogEntry** — one row per meaningful action (create, ingest, field update,
  status change, validation run, readiness-report generation), each carrying an
  `actor` (from the `X-Actor` header) and a `details` JSON blob.

## Validation engine

A validation rule is a pure function `(shipment, latestDocument) => RuleIssue[]`.
`ValidationService` runs a flat array of nine such functions
(`server/src/validation/rules/index.ts`) and aggregates their output — adding a new
rule means adding one function to that array, no engine changes required. Each rule
has its own unit test file, independent of the database or the HTTP layer. Several
functions cover more than one conceptual check from the design spec (for example
`invoiceValueRule` covers both "missing/invalid value" and "suspicious value over
threshold"; `requiredFieldsRule` loops over every spec field once instead of one
function per field), which is why nine functions implement roughly a dozen
individually-listed rules.

## Readiness report

Computed live from current shipment + issue state (not persisted as its own
table — it's derived data, always in sync). Each `GET` still logs an audit event,
since generating a report for human review is itself an action worth tracking.

## Trade-offs

See `ASSUMPTIONS_AND_AI_USAGE.md` for the full list of documented assumptions
(severity thresholds, review-window length, `synchronize: true` instead of
migrations, no auth/RBAC, mocked ISO lookups).
