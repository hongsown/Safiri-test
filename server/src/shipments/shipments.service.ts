import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { Shipment, ShipmentStatus } from './entities/shipment.entity';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { AuditLogService } from '../audit-log/audit-log.service';
import { AuditAction } from '../audit-log/entities/audit-log-entry.entity';

const DECIMAL_FIELDS = ['invoiceValue', 'grossWeightKg', 'netWeightKg'];

@Injectable()
export class ShipmentsService {
  constructor(
    @InjectRepository(Shipment) private readonly repo: Repository<Shipment>,
    private readonly auditLog: AuditLogService,
  ) {}

  async create(dto: CreateShipmentDto, actor: string): Promise<Shipment> {
    const shipment = this.repo.create(dto as DeepPartial<Shipment>);
    try {
      const saved = await this.repo.save(shipment);
      await this.auditLog.log(saved.id, AuditAction.SHIPMENT_CREATED, actor, {
        shipmentReference: saved.shipmentReference,
      });
      return saved;
    } catch (error: any) {
      if (error.code === '23505') {
        throw new ConflictException(`Shipment reference "${dto.shipmentReference}" already exists`);
      }
      throw error;
    }
  }

  async findOneOrFail(id: string): Promise<Shipment> {
    const shipment = await this.repo.findOneBy({ id });
    if (!shipment) throw new NotFoundException(`Shipment ${id} not found`);
    return shipment;
  }

  async findAll(): Promise<Shipment[]> {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  async updateFields(id: string, dto: UpdateShipmentDto, actor: string): Promise<Shipment> {
    const shipment = await this.findOneOrFail(id);
    const changes: { field: string; from: unknown; to: unknown }[] = [];
    for (const [field, to] of Object.entries(dto)) {
      if (to === undefined) continue;
      const from = (shipment as any)[field];
      const comparableFrom =
        DECIMAL_FIELDS.includes(field) && from !== null && from !== undefined
          ? Number(from)
          : from;
      if (comparableFrom !== to) {
        changes.push({ field, from: from ?? null, to });
        (shipment as any)[field] = to;
      }
    }
    const saved = await this.repo.save(shipment);
    if (changes.length > 0) {
      await this.auditLog.log(id, AuditAction.FIELD_UPDATED, actor, { changes });
    }
    return saved;
  }

  async updateStatus(id: string, status: ShipmentStatus, actor: string): Promise<Shipment> {
    const shipment = await this.findOneOrFail(id);
    const from = shipment.status;
    shipment.status = status;
    const saved = await this.repo.save(shipment);
    await this.auditLog.log(id, AuditAction.STATUS_CHANGED, actor, { from, to: status });
    return saved;
  }
}
