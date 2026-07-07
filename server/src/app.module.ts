import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { Shipment } from './shipments/entities/shipment.entity';
import { AuditLogEntry } from './audit-log/entities/audit-log-entry.entity';
import { Document } from './documents/entities/document.entity';
import { ValidationIssue } from './validation/entities/validation-issue.entity';
import { ShipmentsModule } from './shipments/shipments.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: process.env.NODE_ENV === 'test' ? '.env.test' : '.env',
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        url: config.get<string>('DATABASE_URL'),
        entities: [Shipment, AuditLogEntry, Document, ValidationIssue],
        synchronize: true,
      }),
    }),
    ShipmentsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
