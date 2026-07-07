# Assumptions, Trade-offs, and AI Tool Usage

## Documented assumptions

- **Severity thresholds are illustrative, not regulatory.** The $10,000,000
  "suspicious invoice value" threshold and the 14-day arrival-date review window
  are reasonable placeholders for a take-home, not sourced from a specific customs
  regime. In production these would be configurable per trade lane / commodity
  class, likely informed by historical shipment data.
- **HS code and container-number checks are format-only.** `hsCode` is validated
  against a shape regex (`\d{4}(\.\d{2}){0,2}`), not the real WCO nomenclature.
  `containerNumber` is validated against the full ISO 6346 standard (letter-to-value
  mapping + weighted check digit), which is a real, deterministic algorithm — but it
  only confirms the number is *well-formed*, not that it corresponds to a real,
  currently-in-use container.
- **ISO 3166/4217 lookups are small, hardcoded, non-exhaustive sets** (~15-20 codes
  each), which is why an unrecognized code is MEDIUM severity, not CRITICAL — the
  system's own reference data could be the gap, not the shipment's. A production
  version would use the full official lists, refreshed on each standard's (infrequent)
  revision cycle.
- **Duplicate shipment references are rejected at creation (`409`), not flagged as a
  post-hoc validation issue** — a shipment reference is a primary business key, so
  the earliest correct place to enforce uniqueness is a DB constraint at write time,
  not a rule that runs after the fact.
- **`TypeOrmModule` uses `synchronize: true` instead of migrations.** Reasonable for
  a take-home's iteration speed; a production service would use versioned TypeORM
  migrations instead, since `synchronize` can silently drop columns on schema changes.
- **No authentication/RBAC.** Actor attribution is a self-reported `X-Actor` header,
  defaulting to `"system"`. This is explicitly named as an optional bonus feature in
  the take-home and was left out to focus the available time on the validation engine
  and auditability, which carry more of the evaluation weight.
- **The take-home's own sample container number (`MSCU1234567`) fails ISO 6346
  check-digit validation.** This was left as-is rather than "fixed" in the seed data
  (`server/seed/sample-shipment.json`), since it demonstrates the container-number
  rule actually catching something on first use, on real input, without needing a
  contrived test fixture.
- **`shipmentId` columns on `Document`, `ValidationIssue`, and `AuditLogEntry` are
  plain varchar, with no FK constraint and no explicit index.** Acceptable at
  take-home scale under `synchronize: true`; a production version would add real
  foreign keys plus indexes on those columns via versioned migrations.
- **Re-running validation on a manually `APPROVED`/`ON_HOLD` shipment recomputes its
  status to `BLOCKED`/`READY_FOR_REVIEW`.** This is deliberate spec semantics —
  validation is the source of truth for status — not a bug; a re-approval workflow
  (e.g. requiring a fresh manual sign-off after a re-validation overwrites an
  approval) is future work, out of scope here.

## Public data sources for a production version

No live external calls are made in this submission. If this went to production:

- **WCO Harmonized System** — source of truth for real HS classification (vs. this
  submission's format-only check). WCO revises the nomenclature on a ~5-year cycle;
  a production integration would cache the current edition and diff on each
  revision, not call an API per request.
- **ISO 3166 / ISO 4217** — the mocked sets here would be replaced with the full
  published lists. Both standards change rarely; a scheduled monthly refresh job
  would be more than sufficient.
- **UN Comtrade / World Bank WITS / USITC HTS** — candidate sources for
  commodity-country plausibility checks and US-bound tariff detail. Out of scope
  here; would need a licensing/rate-limit review before live integration.
- None of the above should be presented to an end user as legal or customs advice —
  it supports human review, it doesn't replace it.

## AI tool usage

This submission was built with **Claude Code** (Anthropic), used across the full
lifecycle:

- **Brainstorming and design** — the data model, validation rule set (including
  concrete severities and thresholds), module boundaries, and status lifecycle were
  proposed by the assistant and reviewed interactively, one decision at a time
  (stack choice, ORM, persistence, bonus scope, document-ingestion semantics, actor
  model) before being written into `docs/superpowers/specs/2026-07-06-shipment-compliance-design.md`.
- **Implementation plan** — `docs/superpowers/plans/2026-07-06-shipment-compliance-plan.md`
  breaks the design into test-first, independently committable tasks.
- **Code** — entities, DTOs, services, controllers, validation rules, and the React
  dashboard were AI-drafted following that plan, then reviewed for correctness
  against the spec's functional requirements, all audit event types, and all listed
  endpoints — and against the test suite actually passing (`npm test` in `/server`,
  61/61), not merely compiling.
  - The design's validation-rule table has 11 rule rows (severity-bearing) plus a
    12th "Duplicate shipment reference" row explicitly marked with no severity,
    since it's enforced as a DB unique constraint (`409` at creation), not a
    post-hoc validation rule — see `shipments.service.ts`'s `ConflictException`.
  - Those 11 rule rows map onto 8 implementation functions in
    `server/src/validation/rules/`, via legitimate merging: `requiredFieldsRule`
    covers "missing required field (generic)," "missing country of origin,"
    "missing Bill of Lading number," and the missing half of "missing/invalid
    invoice value" (all as one required-fields sweep over
    `REQUIRED_FIELDS`/`CRITICAL_FIELDS`); `invoiceValueRule` covers the remaining
    "invalid (≤0)" half plus the separate "> $10,000,000 suspicious" row;
    `hsCodeRule`, `weightRule`, `containerNumberRule`, `packagingRule`,
    `arrivalDateRule`, and `documentMismatchRule` each cover one row 1:1.
  - A 9th function, `isoCodesRule`, exists in the codebase but isn't a merge of
    any of the 11 rows — it's added scope, written because the take-home's
    "Public Data Sources" section calls for ISO 3166/4217 country/currency code
    recognition, not because the design's rule table asked for it.

- **What was specifically checked, not just accepted:** the ISO 6346 check-digit
  algorithm was hand-verified against the standard's own worked example
  (`CSQU3054383`, expected check digit `3`) before being trusted in a rule — that
  exact case is now a permanent regression test in
  `server/src/common/container-number.util.spec.ts`. The module dependency graph
  (`ShipmentsModule` → `Documents`/`Validation`/`ReadinessReport`, each
  independently re-declaring its own `TypeOrmModule.forFeature([...])` rather than
  importing a shared module) was a deliberate choice to avoid a circular-import
  alternative that Nest would reject at boot time.

### Bugs the plan's own generated code had, caught by verification rather than assumed away

These are the concrete instances where following "trust, but verify" surfaced real
defects in AI-generated code or AI-drafted plan steps, rather than accepting
first-pass output:

1. **App wouldn't boot at Task 1.** The plan's original `app.module.ts` injected
   `ConfigService` into `TypeOrmModule.forRootAsync` without registering
   `ConfigModule.forRoot({ isGlobal: true })` first, so Nest couldn't resolve the
   dependency at startup. Caught immediately by the Task 1 verification step
   (`curl /health` failing, not a passing test masking it), fixed with the
   idiomatic one-liner (`isGlobal: true`) instead of a workaround.
2. **NestJS constructor DI silently broke under Vitest at Task 4.** Vitest's default
   esbuild transform strips `emitDecoratorMetadata`, so Nest's e2e test module could
   instantiate controllers/services but resolve their constructor-injected
   dependencies to `undefined` — no compile error, just runtime `undefined` calls
   deep in a test. Root-caused to the transform (not the test or the service code)
   and fixed with the ecosystem-standard `unplugin-swc` transform in
   `server/vitest.config.ts`. Separately, the default Vitest `include` glob only
   matched `*.spec.ts`, silently skipping every `*.e2e-spec.ts` file (the hyphen
   breaks the naive suffix match) — the include list was widened to catch both, or
   the entire e2e suite would have been dead code that never ran.
3. **A real audit-integrity bug in `updateFields`, found on code review, not on
   first write.** TypeORM returns `decimal` columns (`invoiceValue`,
   `grossWeightKg`, `netWeightKg`) as strings, while the update DTO supplies
   numbers; the original `!==` comparison treated `"48250.00" !== 48250.0` as a
   real change and logged a spurious `FIELD_UPDATED` audit entry for a value that
   hadn't actually changed — corrupting the audit trail's meaning on every PATCH
   touching those fields. This was in the plan's own generated service code and
   survived until an adversarial review pass looked specifically for it. Fixed by
   numerically comparing the three decimal-backed fields
   (`server/src/shipments/shipments.service.ts`), with a regression test proving no
   audit entry is written when a decimal value is round-tripped unchanged. This is
   the clearest example in this submission of not blindly trusting generated
   output — the bug compiled, passed a naive test, and only broke under scrutiny of
   what the audit log is actually supposed to guarantee.
4. **Secrets almost shipped.** The scaffold step initially committed real `.env`
   files. Caught in review before this task, `.env`/`.env.test` were untracked,
   `server/.gitignore` was added, and `.env.example` / `.env.test.example`
   templates were committed in their place.
5. **`strict: true` (`strictPropertyInitialization`) forced deviations from the
   AI-drafted entity snippets**, which had assumed non-strict TypeScript defaults:
   required TypeORM columns needed `!` definite-assignment assertions
   (`id!: string`), nullable columns needed explicit `= null` initializers rather
   than being left undefined, and plain string columns needed an explicit
   `{ type: 'varchar' }` (TypeORM can't always infer a column type from a bare
   `string` field under `strict` mode). None of this changed behavior; all of it
   was necessary for `tsc` to accept code an unreviewed AI suggestion had produced
   for a looser tsconfig.

See also the container-number seed-data assumption above (`MSCU1234567` failing its
own check digit) — kept deliberately rather than "fixed," since it's the cleanest
evidence in this repo that the validation engine works on unmodified real input, not
just on hand-crafted test fixtures.

- **Where a suggestion would have been rejected, had it come up:** treating
  duplicate shipment references purely as a post-validation issue (rather than a DB
  constraint) was considered and rejected in favor of the `409`-at-creation
  approach, since a reference collision is a data-integrity problem, not a
  data-quality one — see the assumptions above.
