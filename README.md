# Shipment Compliance Automation

Backend workflow for shipment document ingestion, validation, readiness reporting,
and auditability, built for the Safiri AI Software Engineer take-home. See
`ARCHITECTURE.md` for the design rationale and `ASSUMPTIONS_AND_AI_USAGE.md` for
documented assumptions, trade-offs, and AI tool usage.

## Setup

Requires Docker and Node.js 18+.

```bash
docker compose up -d              # starts Postgres (dev + test databases)

cd server
npm install
cp .env.example .env               # and .env.test.example -> .env.test
npm run start:dev                  # Nest API on http://localhost:3000

# in a second terminal
cd web
npm install
npm run dev                        # dashboard on http://localhost:5173
```

Run the backend test suite (unit + e2e, 61 tests):

```bash
cd server && npm test
```

Build for production:

```bash
cd server && npm run build && npm run start   # compiled Nest app
cd web && npm run build                        # static dashboard bundle
```

## Sample workflow (curl)

```bash
# 1. Create a shipment
curl -s -X POST http://localhost:3000/shipments \
  -H 'Content-Type: application/json' \
  -d '{"shipmentReference": "SAF-IMP-2026-0007"}'

# 2. Ingest document data (see server/seed/sample-shipment.json)
curl -s -X POST http://localhost:3000/shipments/<id>/documents \
  -H 'Content-Type: application/json' \
  -d '{"rawPayload": '"$(cat server/seed/sample-shipment.json)"'}'

# 3. Apply a reviewed field onto the shipment record
curl -s -X PATCH http://localhost:3000/shipments/<id> \
  -H 'Content-Type: application/json' \
  -d '{"exporter": "BlueRiver Manufacturing Ltd"}'

# 4. Run validation
curl -s -X POST http://localhost:3000/shipments/<id>/validate

# 5. Fetch the readiness report
curl -s http://localhost:3000/shipments/<id>/readiness-report

# 6. Fetch the audit log
curl -s http://localhost:3000/shipments/<id>/audit-log
```

## API reference

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Boot / DB-connectivity check, returns `{"status":"ok"}` |
| POST | `/shipments` | Create a shipment (`shipmentReference` required, all other fields optional) |
| GET | `/shipments` | List shipments, newest first |
| GET | `/shipments/:id` | Fetch a shipment |
| PATCH | `/shipments/:id` | Apply field updates (e.g. after reviewing an ingested document) |
| PATCH | `/shipments/:id/status` | Manual status override |
| POST | `/shipments/:id/documents` | Ingest a document snapshot (JSON payload, snake_case keys) |
| POST | `/shipments/:id/validate` | Run the validation engine, persist issues, update status |
| GET | `/shipments/:id/issues` | Current validation issues |
| GET | `/shipments/:id/readiness-report` | Computed readiness report (also logs an audit event) |
| GET | `/shipments/:id/audit-log` | Full audit history for the shipment |

All requests may include an `X-Actor` header for audit attribution (defaults to
`"system"`). Duplicate `shipmentReference` on create returns `409`. Unknown shipment
ids return `404`. Invalid request bodies return `400` with field-level messages
(Nest's default `ValidationPipe` error shape).

## Public data sources (documented, not live-integrated)

No live external API calls are made in this submission — see
`ASSUMPTIONS_AND_AI_USAGE.md` for what's mocked vs. what a production integration
would look like (WCO Harmonized System, UN Comtrade, ISO 3166/4217, etc.). Nothing
in this system should be treated as legal or customs advice.

## Screenshots

Shipment list:

![Shipment list](docs/screenshots/dashboard-list.png)

Shipment detail — fields, document ingestion, validation issues, and audit log:

![Shipment detail](docs/screenshots/dashboard-detail.png)
