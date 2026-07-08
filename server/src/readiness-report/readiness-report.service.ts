import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Shipment } from '../shipments/entities/shipment.entity';
import { ValidationIssue, IssueSeverity } from '../validation/entities/validation-issue.entity';
import { AuditLogService } from '../audit-log/audit-log.service';
import { AuditAction } from '../audit-log/entities/audit-log-entry.entity';

const BLOCKING_SEVERITIES = [IssueSeverity.CRITICAL, IssueSeverity.HIGH];

@Injectable()
export class ReadinessReportService {
  constructor(
    @InjectRepository(Shipment) private readonly shipmentsRepo: Repository<Shipment>,
    @InjectRepository(ValidationIssue) private readonly issuesRepo: Repository<ValidationIssue>,
    private readonly auditLog: AuditLogService,
  ) {}

  async build(shipmentId: string, actor: string) {
    const shipment = await this.shipmentsRepo.findOneBy({ id: shipmentId });
    if (!shipment) throw new NotFoundException(`Shipment ${shipmentId} not found`);

    const issues = await this.issuesRepo.find({ where: { shipmentId }, order: { createdAt: 'ASC' } });
    const criticalBlockers = issues.filter((issue) => BLOCKING_SEVERITIES.includes(issue.severity));
    const warnings = issues.filter((issue) => !BLOCKING_SEVERITIES.includes(issue.severity));
    const suggestedNextActions = Array.from(
      new Set((criticalBlockers.length > 0 ? criticalBlockers : issues).map((issue) => issue.suggestedAction)),
    );

    const report = {
      shipmentSummary: {
        id: shipment.id,
        shipmentReference: shipment.shipmentReference,
        exporter: shipment.exporter,
        importer: shipment.importer,
        goodsDescription: shipment.goodsDescription,
      },
      status: shipment.status,
      issueCount: issues.length,
      criticalBlockers,
      warnings,
      suggestedNextActions,
      humanReviewRequired: criticalBlockers.length > 0,
    };

    await this.auditLog.log(shipmentId, AuditAction.READINESS_REPORT_GENERATED, actor, {
      issueCount: issues.length,
      humanReviewRequired: report.humanReviewRequired,
    });

    return report;
  }
}
