import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Shipments (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    dataSource = moduleRef.get(DataSource);
  });

  beforeEach(async () => {
    await dataSource.synchronize(true);
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates a shipment and returns it with DRAFT status', async () => {
    const res = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'SAF-IMP-2026-0007' })
      .expect(201);

    expect(res.body.shipmentReference).toBe('SAF-IMP-2026-0007');
    expect(res.body.status).toBe('DRAFT');
  });

  it('rejects a duplicate shipment reference with 409', async () => {
    await request(app.getHttpServer()).post('/shipments').send({ shipmentReference: 'DUP-001' }).expect(201);
    await request(app.getHttpServer()).post('/shipments').send({ shipmentReference: 'DUP-001' }).expect(409);
  });

  it('rejects a missing shipmentReference with 400', async () => {
    await request(app.getHttpServer()).post('/shipments').send({}).expect(400);
  });

  it('fetches a shipment by id', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'GET-001' })
      .expect(201);

    const res = await request(app.getHttpServer()).get(`/shipments/${created.body.id}`).expect(200);
    expect(res.body.shipmentReference).toBe('GET-001');
  });

  it('returns 404 for an unknown shipment id', async () => {
    await request(app.getHttpServer())
      .get('/shipments/00000000-0000-0000-0000-000000000000')
      .expect(404);
  });

  it('lists all shipments', async () => {
    await request(app.getHttpServer()).post('/shipments').send({ shipmentReference: 'LIST-001' }).expect(201);
    await request(app.getHttpServer()).post('/shipments').send({ shipmentReference: 'LIST-002' }).expect(201);

    const res = await request(app.getHttpServer()).get('/shipments').expect(200);
    expect(res.body).toHaveLength(2);
  });

  it('ingests a document as a snapshot without overwriting shipment fields, and moves status to PENDING_VALIDATION', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'DOC-001' })
      .expect(201);

    const doc = await request(app.getHttpServer())
      .post(`/shipments/${created.body.id}/documents`)
      .send({ rawPayload: { exporter: 'BlueRiver Manufacturing Ltd', hs_code: '8413.70' } })
      .expect(201);

    expect(doc.body.parsedFields).toEqual({ exporter: 'BlueRiver Manufacturing Ltd', hsCode: '8413.70' });

    const shipment = await request(app.getHttpServer()).get(`/shipments/${created.body.id}`).expect(200);
    expect(shipment.body.exporter).toBeNull();
    expect(shipment.body.status).toBe('PENDING_VALIDATION');
  });

  it('returns 404 when ingesting a document for an unknown shipment', async () => {
    await request(app.getHttpServer())
      .post('/shipments/00000000-0000-0000-0000-000000000000/documents')
      .send({ rawPayload: {} })
      .expect(404);
  });

  it('applies a field update and logs FIELD_UPDATED with a before/after diff', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'PATCH-001' })
      .expect(201);

    const updated = await request(app.getHttpServer())
      .patch(`/shipments/${created.body.id}`)
      .send({ exporter: 'BlueRiver Manufacturing Ltd' })
      .expect(200);

    expect(updated.body.exporter).toBe('BlueRiver Manufacturing Ltd');

    const log = await request(app.getHttpServer()).get(`/shipments/${created.body.id}/audit-log`).expect(200);
    const fieldUpdate = log.body.find((e: any) => e.action === 'FIELD_UPDATED');
    expect(fieldUpdate.details.changes).toEqual([{ field: 'exporter', from: null, to: 'BlueRiver Manufacturing Ltd' }]);
  });

  it('does not log a spurious FIELD_UPDATED when patching a decimal field with its unchanged numeric value', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'PATCH-002', invoiceValue: 100 })
      .expect(201);

    // Re-fetch to confirm the entity is persisted with the decimal column's
    // string representation (e.g. "100.00"), as TypeORM returns for `decimal` columns.
    const fetched = await request(app.getHttpServer())
      .get(`/shipments/${created.body.id}`)
      .expect(200);
    expect(fetched.body.invoiceValue).toBe('100.00');

    await request(app.getHttpServer())
      .patch(`/shipments/${created.body.id}`)
      .send({ invoiceValue: 100 })
      .expect(200);

    const log = await request(app.getHttpServer()).get(`/shipments/${created.body.id}/audit-log`).expect(200);
    const fieldUpdates = log.body.filter((e: any) => e.action === 'FIELD_UPDATED');
    const hasInvoiceValueChange = fieldUpdates.some((e: any) =>
      e.details.changes.some((c: any) => c.field === 'invoiceValue'),
    );
    expect(hasInvoiceValueChange).toBe(false);
  });

  it('applies a manual status override and logs STATUS_CHANGED', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'STATUS-001' })
      .expect(201);

    const updated = await request(app.getHttpServer())
      .patch(`/shipments/${created.body.id}/status`)
      .send({ status: 'ON_HOLD' })
      .expect(200);

    expect(updated.body.status).toBe('ON_HOLD');

    const log = await request(app.getHttpServer()).get(`/shipments/${created.body.id}/audit-log`).expect(200);
    const statusChange = log.body.find((e: any) => e.action === 'STATUS_CHANGED');
    expect(statusChange.details).toEqual({ from: 'DRAFT', to: 'ON_HOLD' });
  });

  it('rejects an invalid status value with 400', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'STATUS-002' })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/shipments/${created.body.id}/status`)
      .send({ status: 'NOT_A_REAL_STATUS' })
      .expect(400);
  });

  it('runs validation, persists issues, and blocks a shipment with critical/high issues', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({
        shipmentReference: 'VALIDATE-001',
        exporter: 'BlueRiver Manufacturing Ltd',
        importer: 'Eastland Retail Group',
        invoiceNumber: 'INV-77821',
        invoiceValue: 48250.0,
        currency: 'USD',
        goodsDescription: 'Industrial water pumps and spare impellers',
        hsCode: '8413.70',
        countryOfOrigin: 'CN',
        grossWeightKg: 12750,
        netWeightKg: 12100,
        numberOfPackages: 42,
        containerNumber: 'MSCU1234567',
        billOfLadingNumber: 'BL-SHA-7788',
        packagingType: 'wooden crates',
        arrivalDate: '2000-01-01',
      })
      .expect(201);

    const result = await request(app.getHttpServer()).post(`/shipments/${created.body.id}/validate`).expect(201);

    const issueTypes = result.body.map((i: any) => i.issueType);
    expect(issueTypes).toContain('WOOD_PACKAGING_MISSING_CERTIFICATION');
    expect(issueTypes).toContain('ARRIVAL_DATE_OUTSIDE_REVIEW_WINDOW');
    expect(issueTypes).toContain('INVALID_CONTAINER_NUMBER_FORMAT');

    const shipment = await request(app.getHttpServer()).get(`/shipments/${created.body.id}`).expect(200);
    expect(shipment.body.status).toBe('BLOCKED');

    const log = await request(app.getHttpServer()).get(`/shipments/${created.body.id}/audit-log`).expect(200);
    expect(log.body.some((e: any) => e.action === 'VALIDATION_RUN')).toBe(true);
  });

  it('marks a fully clean shipment as READY_FOR_REVIEW', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({
        shipmentReference: 'VALIDATE-002',
        exporter: 'BlueRiver Manufacturing Ltd',
        importer: 'Eastland Retail Group',
        invoiceNumber: 'INV-77821',
        invoiceValue: 48250.0,
        currency: 'USD',
        goodsDescription: 'Industrial water pumps and spare impellers',
        hsCode: '8413.70',
        countryOfOrigin: 'CN',
        grossWeightKg: 12750,
        netWeightKg: 12100,
        numberOfPackages: 42,
        containerNumber: 'CSQU3054383',
        billOfLadingNumber: 'BL-SHA-7788',
        packagingType: 'cardboard boxes',
        arrivalDate: new Date().toISOString().slice(0, 10),
      })
      .expect(201);

    await request(app.getHttpServer()).post(`/shipments/${created.body.id}/validate`).expect(201);

    const shipment = await request(app.getHttpServer()).get(`/shipments/${created.body.id}`).expect(200);
    expect(shipment.body.status).toBe('READY_FOR_REVIEW');
  });

  it('returns 404 when validating an unknown shipment', async () => {
    await request(app.getHttpServer())
      .post('/shipments/00000000-0000-0000-0000-000000000000/validate')
      .expect(404);
  });

  it('returns the current issues for a shipment after validation', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'ISSUES-001' })
      .expect(201);

    await request(app.getHttpServer()).post(`/shipments/${created.body.id}/validate`).expect(201);

    const res = await request(app.getHttpServer()).get(`/shipments/${created.body.id}/issues`).expect(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((i: any) => i.shipmentId === created.body.id)).toBe(true);
  });

  it('returns 404 for issues on an unknown shipment', async () => {
    await request(app.getHttpServer())
      .get('/shipments/00000000-0000-0000-0000-000000000000/issues')
      .expect(404);
  });

  it('generates a readiness report reflecting current issues and logs the generation event', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'REPORT-001' })
      .expect(201);

    await request(app.getHttpServer()).post(`/shipments/${created.body.id}/validate`).expect(201);

    const report = await request(app.getHttpServer())
      .get(`/shipments/${created.body.id}/readiness-report`)
      .expect(200);

    expect(report.body.shipmentSummary.shipmentReference).toBe('REPORT-001');
    expect(report.body.humanReviewRequired).toBe(true);
    expect(report.body.criticalBlockers.length).toBeGreaterThan(0);
    expect(report.body.issueCount).toBe(report.body.criticalBlockers.length + report.body.warnings.length);

    const log = await request(app.getHttpServer()).get(`/shipments/${created.body.id}/audit-log`).expect(200);
    expect(log.body.some((e: any) => e.action === 'READINESS_REPORT_GENERATED')).toBe(true);
  });

  it('returns 404 for a readiness report on an unknown shipment', async () => {
    await request(app.getHttpServer())
      .get('/shipments/00000000-0000-0000-0000-000000000000/readiness-report')
      .expect(404);
  });

  it('does not raise DOCUMENT_SHIPMENT_MISMATCH when an ingested document restates the same decimal-backed values as numbers', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({
        shipmentReference: 'MISMATCH-001',
        exporter: 'BlueRiver Manufacturing Ltd',
        importer: 'Eastland Retail Group',
        invoiceNumber: 'INV-77821',
        invoiceValue: 48250.0,
        currency: 'USD',
        goodsDescription: 'Industrial water pumps and spare impellers',
        hsCode: '8413.70',
        countryOfOrigin: 'CN',
        grossWeightKg: 12750,
        netWeightKg: 12100,
        numberOfPackages: 42,
        containerNumber: 'CSQU3054383',
        billOfLadingNumber: 'BL-SHA-7788',
        packagingType: 'cardboard boxes',
        arrivalDate: new Date().toISOString().slice(0, 10),
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/shipments/${created.body.id}/documents`)
      .send({
        rawPayload: {
          exporter: 'BlueRiver Manufacturing Ltd',
          importer: 'Eastland Retail Group',
          invoice_number: 'INV-77821',
          invoice_value: 48250.0,
          currency: 'USD',
          goods_description: 'Industrial water pumps and spare impellers',
          hs_code: '8413.70',
          country_of_origin: 'CN',
          gross_weight_kg: 12750,
          net_weight_kg: 12100,
          number_of_packages: 42,
          container_number: 'CSQU3054383',
          bill_of_lading_number: 'BL-SHA-7788',
          packaging_type: 'cardboard boxes',
        },
      })
      .expect(201);

    const result = await request(app.getHttpServer()).post(`/shipments/${created.body.id}/validate`).expect(201);

    const issueTypes = result.body.map((i: any) => i.issueType);
    expect(issueTypes).not.toContain('DOCUMENT_SHIPMENT_MISMATCH');
  });
});
