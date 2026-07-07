import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLogEntry, AuditAction } from './entities/audit-log-entry.entity';

@Injectable()
export class AuditLogService {
  constructor(
    @InjectRepository(AuditLogEntry) private readonly repo: Repository<AuditLogEntry>,
  ) {}

  async log(
    shipmentId: string,
    action: AuditAction,
    actor: string,
    details: Record<string, any> | null = null,
  ): Promise<AuditLogEntry> {
    const entry = this.repo.create({ shipmentId, action, actor, details });
    return this.repo.save(entry);
  }

  async findByShipment(shipmentId: string): Promise<AuditLogEntry[]> {
    return this.repo.find({ where: { shipmentId }, order: { timestamp: 'ASC' } });
  }
}
