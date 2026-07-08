import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Shipment } from '../shipments/entities/shipment.entity';
import { ValidationIssue } from '../validation/entities/validation-issue.entity';
import { ReadinessReportService } from './readiness-report.service';
import { AuditLogModule } from '../audit-log/audit-log.module';

@Module({
  imports: [TypeOrmModule.forFeature([Shipment, ValidationIssue]), AuditLogModule],
  providers: [ReadinessReportService],
  exports: [ReadinessReportService, TypeOrmModule],
})
export class ReadinessReportModule {}
