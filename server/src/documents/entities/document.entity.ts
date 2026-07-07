import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('documents')
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  shipmentId!: string;

  @Column('jsonb')
  rawPayload!: Record<string, any>;

  @Column('jsonb')
  parsedFields!: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;
}
