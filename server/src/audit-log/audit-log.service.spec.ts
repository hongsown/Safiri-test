import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { DataSource } from 'typeorm';
import { AuditLogEntry, AuditAction } from './entities/audit-log-entry.entity';
import { AuditLogService } from './audit-log.service';

describe('AuditLogService', () => {
  let dataSource: DataSource;
  let service: AuditLogService;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'postgres',
      url: process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/shipment_compliance_test',
      entities: [AuditLogEntry],
      synchronize: true,
      dropSchema: true,
    });
    await dataSource.initialize();
    service = new AuditLogService(dataSource.getRepository(AuditLogEntry));
  });

  afterAll(async () => {
    await dataSource.destroy();
  });

  it('logs an entry and retrieves it by shipment, oldest first', async () => {
    const shipmentId = 'shipment-1';
    await service.log(shipmentId, AuditAction.SHIPMENT_CREATED, 'system', { note: 'first' });
    await service.log(shipmentId, AuditAction.VALIDATION_RUN, 'ops-user', { issueCount: 3 });

    const entries = await service.findByShipment(shipmentId);

    expect(entries).toHaveLength(2);
    expect(entries[0].action).toBe(AuditAction.SHIPMENT_CREATED);
    expect(entries[0].actor).toBe('system');
    expect(entries[1].action).toBe(AuditAction.VALIDATION_RUN);
    expect(entries[1].details).toEqual({ issueCount: 3 });
  });
});
