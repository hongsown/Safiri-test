import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { Shipment } from './entities/shipment.entity';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { AuditLogService } from '../audit-log/audit-log.service';
import { AuditAction } from '../audit-log/entities/audit-log-entry.entity';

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
}
