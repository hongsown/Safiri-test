import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum ShipmentStatus {
  DRAFT = 'DRAFT',
  PENDING_VALIDATION = 'PENDING_VALIDATION',
  READY_FOR_REVIEW = 'READY_FOR_REVIEW',
  BLOCKED = 'BLOCKED',
  APPROVED = 'APPROVED',
  ON_HOLD = 'ON_HOLD',
}

@Entity('shipments')
export class Shipment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', unique: true })
  shipmentReference!: string;

  @Column({ type: 'varchar', nullable: true })
  exporter: string | null = null;

  @Column({ type: 'varchar', nullable: true })
  importer: string | null = null;

  @Column({ type: 'varchar', nullable: true })
  invoiceNumber: string | null = null;

  @Column('decimal', { precision: 14, scale: 2, nullable: true })
  invoiceValue: string | null = null;

  @Column({ type: 'varchar', nullable: true })
  currency: string | null = null;

  @Column({ type: 'varchar', nullable: true })
  goodsDescription: string | null = null;

  @Column({ type: 'varchar', nullable: true })
  hsCode: string | null = null;

  @Column({ type: 'varchar', nullable: true })
  countryOfOrigin: string | null = null;

  @Column('decimal', { precision: 12, scale: 2, nullable: true })
  grossWeightKg: string | null = null;

  @Column('decimal', { precision: 12, scale: 2, nullable: true })
  netWeightKg: string | null = null;

  @Column('int', { nullable: true })
  numberOfPackages: number | null = null;

  @Column({ type: 'varchar', nullable: true })
  containerNumber: string | null = null;

  @Column({ type: 'varchar', nullable: true })
  billOfLadingNumber: string | null = null;

  @Column({ type: 'varchar', nullable: true })
  packagingType: string | null = null;

  @Column('boolean', { nullable: true })
  ispm15Certified: boolean | null = null;

  @Column('date', { nullable: true })
  arrivalDate: string | null = null;

  @Column({ type: 'enum', enum: ShipmentStatus, default: ShipmentStatus.DRAFT })
  status!: ShipmentStatus;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
