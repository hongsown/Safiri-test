import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ValidationIssue, IssueSeverity } from './entities/validation-issue.entity';
import { Shipment, ShipmentStatus } from '../shipments/entities/shipment.entity';
import { Document } from '../documents/entities/document.entity';
import { ALL_VALIDATION_RULES } from './rules';
import { AuditLogService } from '../audit-log/audit-log.service';
import { AuditAction } from '../audit-log/entities/audit-log-entry.entity';

const BLOCKING_SEVERITIES = [IssueSeverity.CRITICAL, IssueSeverity.HIGH];

@Injectable()
export class ValidationService {
  constructor(
    @InjectRepository(ValidationIssue) private readonly issuesRepo: Repository<ValidationIssue>,
    @InjectRepository(Shipment) private readonly shipmentsRepo: Repository<Shipment>,
    @InjectRepository(Document) private readonly documentsRepo: Repository<Document>,
    private readonly auditLog: AuditLogService,
  ) {}

  async validate(shipmentId: string, actor: string): Promise<ValidationIssue[]> {
    const shipment = await this.shipmentsRepo.findOneBy({ id: shipmentId });
    if (!shipment) throw new NotFoundException(`Shipment ${shipmentId} not found`);

    const latestDocument = await this.documentsRepo.findOne({
      where: { shipmentId },
      order: { createdAt: 'DESC' },
    });

    const ruleIssues = ALL_VALIDATION_RULES.flatMap((rule) => rule(shipment, latestDocument ?? null));

    await this.issuesRepo.delete({ shipmentId });
    const saved = await this.issuesRepo.save(
      ruleIssues.map((issue) => this.issuesRepo.create({ ...issue, shipmentId })),
    );

    const hasBlocker = ruleIssues.some((issue) => BLOCKING_SEVERITIES.includes(issue.severity));
    shipment.status = hasBlocker ? ShipmentStatus.BLOCKED : ShipmentStatus.READY_FOR_REVIEW;
    await this.shipmentsRepo.save(shipment);

    await this.auditLog.log(shipmentId, AuditAction.VALIDATION_RUN, actor, {
      issueCount: saved.length,
      blockerCount: ruleIssues.filter((issue) => BLOCKING_SEVERITIES.includes(issue.severity)).length,
      newStatus: shipment.status,
    });

    return saved;
  }

  async findIssues(shipmentId: string): Promise<ValidationIssue[]> {
    const exists = await this.shipmentsRepo.exists({ where: { id: shipmentId } });
    if (!exists) throw new NotFoundException(`Shipment ${shipmentId} not found`);
    return this.issuesRepo.find({ where: { shipmentId }, order: { createdAt: 'ASC' } });
  }
}
