import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export enum IssueSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

@Entity('validation_issues')
export class ValidationIssue {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  shipmentId!: string;

  @Column({ type: 'varchar' })
  issueType!: string;

  @Column({ type: 'enum', enum: IssueSeverity })
  severity!: IssueSeverity;

  @Column({ type: 'varchar', nullable: true })
  field: string | null = null;

  @Column({ type: 'varchar' })
  explanation!: string;

  @Column({ type: 'varchar' })
  suggestedAction!: string;

  @CreateDateColumn()
  createdAt!: Date;
}
