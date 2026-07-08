import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ValidationIssue } from './entities/validation-issue.entity';
import { Shipment } from '../shipments/entities/shipment.entity';
import { Document } from '../documents/entities/document.entity';
import { ValidationService } from './validation.service';
import { AuditLogModule } from '../audit-log/audit-log.module';

@Module({
  imports: [TypeOrmModule.forFeature([ValidationIssue, Shipment, Document]), AuditLogModule],
  providers: [ValidationService],
  exports: [ValidationService, TypeOrmModule],
})
export class ValidationModule {}
