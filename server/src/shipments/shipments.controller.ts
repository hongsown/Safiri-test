import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ShipmentsService } from './shipments.service';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { Actor } from '../common/actor.decorator';
import { DocumentsService } from '../documents/documents.service';
import { IngestDocumentDto } from '../documents/dto/ingest-document.dto';
import { AuditLogService } from '../audit-log/audit-log.service';
import { ValidationService } from '../validation/validation.service';
import { ReadinessReportService } from '../readiness-report/readiness-report.service';

@Controller('shipments')
export class ShipmentsController {
  constructor(
    private readonly shipmentsService: ShipmentsService,
    private readonly documentsService: DocumentsService,
    private readonly auditLogService: AuditLogService,
    private readonly validationService: ValidationService,
    private readonly readinessReportService: ReadinessReportService,
  ) {}

  @Post()
  create(@Body() dto: CreateShipmentDto, @Actor() actor: string) {
    return this.shipmentsService.create(dto, actor);
  }

  @Get()
  findAll() {
    return this.shipmentsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.shipmentsService.findOneOrFail(id);
  }

  @Patch(':id')
  updateFields(@Param('id') id: string, @Body() dto: UpdateShipmentDto, @Actor() actor: string) {
    return this.shipmentsService.updateFields(id, dto, actor);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateStatusDto, @Actor() actor: string) {
    return this.shipmentsService.updateStatus(id, dto.status, actor);
  }

  @Post(':id/documents')
  ingestDocument(@Param('id') id: string, @Body() dto: IngestDocumentDto, @Actor() actor: string) {
    return this.documentsService.ingest(id, dto, actor);
  }

  @Post(':id/validate')
  validate(@Param('id') id: string, @Actor() actor: string) {
    return this.validationService.validate(id, actor);
  }

  @Get(':id/issues')
  getIssues(@Param('id') id: string) {
    return this.validationService.findIssues(id);
  }

  @Get(':id/readiness-report')
  getReadinessReport(@Param('id') id: string, @Actor() actor: string) {
    return this.readinessReportService.build(id, actor);
  }

  @Get(':id/audit-log')
  async findAuditLog(@Param('id') id: string) {
    await this.shipmentsService.findOneOrFail(id);
    return this.auditLogService.findByShipment(id);
  }
}
