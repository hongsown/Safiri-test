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
});
