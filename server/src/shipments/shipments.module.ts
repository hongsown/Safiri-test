import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Shipment } from './entities/shipment.entity';
import { ShipmentsService } from './shipments.service';
import { ShipmentsController } from './shipments.controller';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { DocumentsModule } from '../documents/documents.module';
import { ValidationModule } from '../validation/validation.module';
import { ReadinessReportModule } from '../readiness-report/readiness-report.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Shipment]),
    AuditLogModule,
    DocumentsModule,
    ValidationModule,
    ReadinessReportModule,
  ],
  providers: [ShipmentsService],
  controllers: [ShipmentsController],
  exports: [ShipmentsService, TypeOrmModule],
})
export class ShipmentsModule {}
