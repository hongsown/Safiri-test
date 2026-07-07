import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export enum AuditAction {
  SHIPMENT_CREATED = 'SHIPMENT_CREATED',
  DOCUMENT_INGESTED = 'DOCUMENT_INGESTED',
  FIELD_UPDATED = 'FIELD_UPDATED',
  VALIDATION_RUN = 'VALIDATION_RUN',
  READINESS_REPORT_GENERATED = 'READINESS_REPORT_GENERATED',
  STATUS_CHANGED = 'STATUS_CHANGED',
}

@Entity('audit_log_entries')
export class AuditLogEntry {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  shipmentId!: string;

  @Column({ type: 'enum', enum: AuditAction })
  action!: AuditAction;

  @Column({ type: 'varchar' })
  actor!: string;

  @Column('jsonb', { nullable: true })
  details: Record<string, any> | null = null;

  @CreateDateColumn()
  timestamp!: Date;
}
