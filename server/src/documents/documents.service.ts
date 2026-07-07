import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Document } from './entities/document.entity';
import { Shipment, ShipmentStatus } from '../shipments/entities/shipment.entity';
import { IngestDocumentDto } from './dto/ingest-document.dto';
import { mapDocumentFields } from './field-mapper';
import { AuditLogService } from '../audit-log/audit-log.service';
import { AuditAction } from '../audit-log/entities/audit-log-entry.entity';

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(Document) private readonly documentsRepo: Repository<Document>,
    @InjectRepository(Shipment) private readonly shipmentsRepo: Repository<Shipment>,
    private readonly auditLog: AuditLogService,
  ) {}

  async ingest(shipmentId: string, dto: IngestDocumentDto, actor: string): Promise<Document> {
    const shipment = await this.shipmentsRepo.findOneBy({ id: shipmentId });
    if (!shipment) throw new NotFoundException(`Shipment ${shipmentId} not found`);

    const parsedFields = mapDocumentFields(dto.rawPayload);
    const document = await this.documentsRepo.save(
      this.documentsRepo.create({ shipmentId, rawPayload: dto.rawPayload, parsedFields }),
    );

    if (shipment.status === ShipmentStatus.DRAFT) {
      shipment.status = ShipmentStatus.PENDING_VALIDATION;
      await this.shipmentsRepo.save(shipment);
    }

    await this.auditLog.log(shipmentId, AuditAction.DOCUMENT_INGESTED, actor, {
      documentId: document.id,
      fieldsParsed: Object.keys(parsedFields),
    });

    return document;
  }
}
