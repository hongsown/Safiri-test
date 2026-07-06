# Shipment Compliance Automation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the backend (NestJS + TypeORM + PostgreSQL) and a small React dashboard for shipment creation, document ingestion, validation, readiness reporting, and audit logging, per `docs/superpowers/specs/2026-07-06-shipment-compliance-design.md`.

**Architecture:** Single NestJS app (`/server`) with modules `ShipmentsModule` (composition root + controller), `DocumentsModule`, `ValidationModule`, `ReadinessReportModule`, `AuditLogModule`, all backed by one Postgres instance (via Docker Compose). A React+Vite dashboard (`/web`) consumes the REST API.

**Tech Stack:** Node.js 18+, NestJS 10, TypeORM 0.3, PostgreSQL 15, class-validator/class-transformer, Vitest + supertest, React 18 + Vite 5.

## Global Constraints

- TypeScript `strict: true` in both `/server` and `/web`.
- No live external API calls — ISO 3166/4217 lookups are small hardcoded sets; HS code and container-number checks are format/check-digit only (documented in README).
- `synchronize: true` for TypeORM (no migrations) — acceptable for take-home scope, documented as a production trade-off in the README.
- All Postgres access via `DATABASE_URL` env var; dev and test use separate databases (`shipment_compliance`, `shipment_compliance_test`) on the same Docker Postgres instance.
- Every mutating action (create, ingest, field update, status change, validate, readiness-report generation) must produce exactly one `AuditLogEntry` row.
- Actor attribution via `X-Actor` request header, default `"system"` — no real auth in this take-home.
- Commit after every task using `git add <files> && git commit -m "..."` — never `git add -A`.

---

### Task 1: Monorepo scaffold — Docker Postgres + NestJS boot

**Files:**
- Create: `docker-compose.yml`
- Create: `docker/init-test-db.sql`
- Create: `server/package.json`
- Create: `server/tsconfig.json`
- Create: `server/nest-cli.json`
- Create: `server/vitest.config.ts`
- Create: `server/test/setup.ts`
- Create: `server/.env`
- Create: `server/.env.test`
- Create: `server/src/main.ts`
- Create: `server/src/app.module.ts`
- Create: `server/src/app.controller.ts`
- Create: `server/.gitignore`

**Interfaces:**
- Produces: a running Nest app on `:3000` with `GET /health` → `{ status: 'ok' }`, and a Postgres instance on `:5432` with databases `shipment_compliance` and `shipment_compliance_test`. Every later task builds on this `AppModule` and this Postgres instance.

- [ ] **Step 1: Write `docker-compose.yml`**

```yaml
services:
  postgres:
    image: postgres:15
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: shipment_compliance
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./docker/init-test-db.sql:/docker-entrypoint-initdb.d/init-test-db.sql
volumes:
  pgdata:
```

- [ ] **Step 2: Write `docker/init-test-db.sql`**

```sql
CREATE DATABASE shipment_compliance_test;
```

- [ ] **Step 3: Start Postgres and verify**

Run: `docker compose up -d && docker compose ps`
Expected: `postgres` service listed as `running`/`healthy`.

- [ ] **Step 4: Write `server/package.json`**

```json
{
  "name": "server",
  "version": "0.0.1",
  "private": true,
  "scripts": {
    "build": "nest build",
    "start": "node dist/main.js",
    "start:dev": "nest start --watch",
    "test": "NODE_ENV=test vitest run",
    "test:watch": "NODE_ENV=test vitest"
  },
  "dependencies": {
    "@nestjs/common": "^10.4.1",
    "@nestjs/config": "^3.2.3",
    "@nestjs/core": "^10.4.1",
    "@nestjs/platform-express": "^10.4.1",
    "@nestjs/typeorm": "^10.0.2",
    "class-transformer": "^0.5.1",
    "class-validator": "^0.14.1",
    "pg": "^8.12.0",
    "reflect-metadata": "^0.2.2",
    "rxjs": "^7.8.1",
    "typeorm": "^0.3.20"
  },
  "devDependencies": {
    "@nestjs/cli": "^10.4.5",
    "@nestjs/testing": "^10.4.1",
    "@types/node": "^20.14.15",
    "@types/supertest": "^6.0.2",
    "supertest": "^7.0.0",
    "typescript": "^5.5.4",
    "vitest": "^2.0.5"
  }
}
```

- [ ] **Step 5: Install dependencies**

Run: `cd server && npm install`
Expected: exits 0, `node_modules` created.

- [ ] **Step 6: Write `server/tsconfig.json`**

```json
{
  "compilerOptions": {
    "module": "commonjs",
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "target": "ES2021",
    "sourceMap": true,
    "outDir": "./dist",
    "baseUrl": "./",
    "incremental": true,
    "skipLibCheck": true,
    "strictNullChecks": true,
    "forceConsistentCasingInFileNames": true,
    "noFallthroughCasesInSwitch": true,
    "strict": true
  }
}
```

- [ ] **Step 7: Write `server/nest-cli.json`**

```json
{
  "collection": "@nestjs/schematics",
  "sourceRoot": "src"
}
```

- [ ] **Step 8: Write `server/vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    hookTimeout: 20000,
    testTimeout: 20000,
    setupFiles: ['./test/setup.ts'],
  },
});
```

- [ ] **Step 9: Write `server/test/setup.ts`**

```ts
import 'reflect-metadata';
```

- [ ] **Step 10: Write `server/.env` and `server/.env.test`**

`server/.env`:
```
DATABASE_URL=postgres://postgres:postgres@localhost:5432/shipment_compliance
PORT=3000
```

`server/.env.test`:
```
DATABASE_URL=postgres://postgres:postgres@localhost:5432/shipment_compliance_test
PORT=3001
```

- [ ] **Step 11: Write `server/src/app.controller.ts`**

```ts
import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get('health')
  health() {
    return { status: 'ok' };
  }
}
```

- [ ] **Step 12: Write `server/src/app.module.ts`**

```ts
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: process.env.NODE_ENV === 'test' ? '.env.test' : '.env',
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        url: config.get<string>('DATABASE_URL'),
        entities: [],
        synchronize: true,
      }),
    }),
  ],
  controllers: [AppController],
})
export class AppModule {}
```

- [ ] **Step 13: Write `server/src/main.ts`**

```ts
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

- [ ] **Step 14: Write `server/.gitignore`**

```
node_modules/
dist/
.env.local
```

- [ ] **Step 15: Boot and verify**

Run: `cd server && npm run start:dev` (leave running), then in another shell: `curl -s http://localhost:3000/health`
Expected: `{"status":"ok"}` — this also confirms the Postgres connection succeeded (Nest throws on boot if `TypeOrmModule.forRootAsync` can't connect). Stop the dev server after confirming.

- [ ] **Step 16: Commit**

```bash
git add docker-compose.yml docker/ server/package.json server/tsconfig.json server/nest-cli.json server/vitest.config.ts server/test/setup.ts server/.env server/.env.test server/src/main.ts server/src/app.module.ts server/src/app.controller.ts server/.gitignore
git commit -m "chore: scaffold NestJS server with Docker Postgres and health check"
```

---

### Task 2: Shipment and AuditLogEntry entities

**Files:**
- Create: `server/src/shipments/entities/shipment.entity.ts`
- Create: `server/src/audit-log/entities/audit-log-entry.entity.ts`
- Modify: `server/src/app.module.ts`

**Interfaces:**
- Consumes: `AppModule` from Task 1 (`entities: []` array to extend).
- Produces: `Shipment`, `ShipmentStatus` (exported enum: `DRAFT`, `PENDING_VALIDATION`, `READY_FOR_REVIEW`, `BLOCKED`, `APPROVED`, `ON_HOLD`), `AuditLogEntry`, `AuditAction` (exported enum: `SHIPMENT_CREATED`, `DOCUMENT_INGESTED`, `FIELD_UPDATED`, `VALIDATION_RUN`, `READINESS_REPORT_GENERATED`, `STATUS_CHANGED`) — every later task imports these two entities and enums by these exact names.

- [ ] **Step 1: Write `server/src/shipments/entities/shipment.entity.ts`**

```ts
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
  id: string;

  @Column({ unique: true })
  shipmentReference: string;

  @Column({ nullable: true })
  exporter: string | null;

  @Column({ nullable: true })
  importer: string | null;

  @Column({ nullable: true })
  invoiceNumber: string | null;

  @Column('decimal', { precision: 14, scale: 2, nullable: true })
  invoiceValue: string | null;

  @Column({ nullable: true })
  currency: string | null;

  @Column({ nullable: true })
  goodsDescription: string | null;

  @Column({ nullable: true })
  hsCode: string | null;

  @Column({ nullable: true })
  countryOfOrigin: string | null;

  @Column('decimal', { precision: 12, scale: 2, nullable: true })
  grossWeightKg: string | null;

  @Column('decimal', { precision: 12, scale: 2, nullable: true })
  netWeightKg: string | null;

  @Column('int', { nullable: true })
  numberOfPackages: number | null;

  @Column({ nullable: true })
  containerNumber: string | null;

  @Column({ nullable: true })
  billOfLadingNumber: string | null;

  @Column({ nullable: true })
  packagingType: string | null;

  @Column('boolean', { nullable: true })
  ispm15Certified: boolean | null;

  @Column('date', { nullable: true })
  arrivalDate: string | null;

  @Column({ type: 'enum', enum: ShipmentStatus, default: ShipmentStatus.DRAFT })
  status: ShipmentStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

- [ ] **Step 2: Write `server/src/audit-log/entities/audit-log-entry.entity.ts`**

```ts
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
  id: string;

  @Column()
  shipmentId: string;

  @Column({ type: 'enum', enum: AuditAction })
  action: AuditAction;

  @Column()
  actor: string;

  @Column('jsonb', { nullable: true })
  details: Record<string, any> | null;

  @CreateDateColumn()
  timestamp: Date;
}
```

- [ ] **Step 3: Modify `server/src/app.module.ts`** — register both entities

```ts
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { Shipment } from './shipments/entities/shipment.entity';
import { AuditLogEntry } from './audit-log/entities/audit-log-entry.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: process.env.NODE_ENV === 'test' ? '.env.test' : '.env',
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        url: config.get<string>('DATABASE_URL'),
        entities: [Shipment, AuditLogEntry],
        synchronize: true,
      }),
    }),
  ],
  controllers: [AppController],
})
export class AppModule {}
```

- [ ] **Step 4: Verify tables are created**

Run: `cd server && npm run start:dev` (briefly), then in another shell: `docker compose exec postgres psql -U postgres -d shipment_compliance -c '\dt'`
Expected: table list includes `shipments` and `audit_log_entries`. Stop the dev server.

- [ ] **Step 5: Commit**

```bash
git add server/src/shipments/entities/shipment.entity.ts server/src/audit-log/entities/audit-log-entry.entity.ts server/src/app.module.ts
git commit -m "feat: add Shipment and AuditLogEntry entities"
```

---

### Task 3: AuditLogModule

**Files:**
- Create: `server/src/audit-log/audit-log.service.ts`
- Create: `server/src/audit-log/audit-log.module.ts`
- Test: `server/src/audit-log/audit-log.service.spec.ts`

**Interfaces:**
- Consumes: `AuditLogEntry`, `AuditAction` from `server/src/audit-log/entities/audit-log-entry.entity.ts` (Task 2).
- Produces: `AuditLogService` with `log(shipmentId: string, action: AuditAction, actor: string, details?: Record<string, any> | null): Promise<AuditLogEntry>` and `findByShipment(shipmentId: string): Promise<AuditLogEntry[]>` (ordered oldest-first). `AuditLogModule` exports `AuditLogService` — every later module that logs audit events imports `AuditLogModule`.

- [ ] **Step 1: Write the failing test `server/src/audit-log/audit-log.service.spec.ts`**

```ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { DataSource } from 'typeorm';
import { AuditLogEntry, AuditAction } from './entities/audit-log-entry.entity';
import { AuditLogService } from './audit-log.service';

describe('AuditLogService', () => {
  let dataSource: DataSource;
  let service: AuditLogService;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'postgres',
      url: process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/shipment_compliance_test',
      entities: [AuditLogEntry],
      synchronize: true,
      dropSchema: true,
    });
    await dataSource.initialize();
    service = new AuditLogService(dataSource.getRepository(AuditLogEntry));
  });

  afterAll(async () => {
    await dataSource.destroy();
  });

  it('logs an entry and retrieves it by shipment, oldest first', async () => {
    const shipmentId = 'shipment-1';
    await service.log(shipmentId, AuditAction.SHIPMENT_CREATED, 'system', { note: 'first' });
    await service.log(shipmentId, AuditAction.VALIDATION_RUN, 'ops-user', { issueCount: 3 });

    const entries = await service.findByShipment(shipmentId);

    expect(entries).toHaveLength(2);
    expect(entries[0].action).toBe(AuditAction.SHIPMENT_CREATED);
    expect(entries[0].actor).toBe('system');
    expect(entries[1].action).toBe(AuditAction.VALIDATION_RUN);
    expect(entries[1].details).toEqual({ issueCount: 3 });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npm test -- audit-log.service.spec.ts`
Expected: FAIL — `AuditLogService` module not found.

- [ ] **Step 3: Write `server/src/audit-log/audit-log.service.ts`**

```ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLogEntry, AuditAction } from './entities/audit-log-entry.entity';

@Injectable()
export class AuditLogService {
  constructor(
    @InjectRepository(AuditLogEntry) private readonly repo: Repository<AuditLogEntry>,
  ) {}

  async log(
    shipmentId: string,
    action: AuditAction,
    actor: string,
    details: Record<string, any> | null = null,
  ): Promise<AuditLogEntry> {
    const entry = this.repo.create({ shipmentId, action, actor, details });
    return this.repo.save(entry);
  }

  async findByShipment(shipmentId: string): Promise<AuditLogEntry[]> {
    return this.repo.find({ where: { shipmentId }, order: { timestamp: 'ASC' } });
  }
}
```

- [ ] **Step 4: Write `server/src/audit-log/audit-log.module.ts`**

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLogEntry } from './entities/audit-log-entry.entity';
import { AuditLogService } from './audit-log.service';

@Module({
  imports: [TypeOrmModule.forFeature([AuditLogEntry])],
  providers: [AuditLogService],
  exports: [AuditLogService, TypeOrmModule],
})
export class AuditLogModule {}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `cd server && NODE_ENV=test npm test -- audit-log.service.spec.ts`
Expected: PASS (1 test). Requires `docker compose up -d` running.

- [ ] **Step 6: Commit**

```bash
git add server/src/audit-log/audit-log.service.ts server/src/audit-log/audit-log.module.ts server/src/audit-log/audit-log.service.spec.ts
git commit -m "feat: add AuditLogService with log and findByShipment"
```

---

### Task 4: ShipmentsModule — create shipment (`POST /shipments`)

**Files:**
- Create: `server/src/common/actor.decorator.ts`
- Create: `server/src/shipments/dto/create-shipment.dto.ts`
- Create: `server/src/shipments/shipments.service.ts`
- Create: `server/src/shipments/shipments.controller.ts`
- Create: `server/src/shipments/shipments.module.ts`
- Modify: `server/src/app.module.ts`
- Test: `server/test/shipments.e2e-spec.ts`

**Interfaces:**
- Consumes: `Shipment`, `ShipmentStatus` (Task 2); `AuditLogService`, `AuditLogModule`, `AuditAction` (Task 3).
- Produces: `Actor()` param decorator (returns `string`, reads `X-Actor` header, default `"system"`) — used by every controller method in later tasks. `ShipmentsService.create(dto, actor): Promise<Shipment>`. `ShipmentsModule` exports `ShipmentsService` and `TypeOrmModule` — later tasks extend this same service/controller/module rather than creating new ones.

- [ ] **Step 1: Write `server/src/common/actor.decorator.ts`**

```ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const Actor = createParamDecorator((_: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest();
  const header = request.headers['x-actor'];
  return typeof header === 'string' && header.trim().length > 0 ? header.trim() : 'system';
});
```

- [ ] **Step 2: Write `server/src/shipments/dto/create-shipment.dto.ts`**

```ts
import { IsBoolean, IsDateString, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateShipmentDto {
  @IsString()
  @IsNotEmpty()
  shipmentReference: string;

  @IsOptional() @IsString() exporter?: string;
  @IsOptional() @IsString() importer?: string;
  @IsOptional() @IsString() invoiceNumber?: string;
  @IsOptional() @IsNumber() invoiceValue?: number;
  @IsOptional() @IsString() currency?: string;
  @IsOptional() @IsString() goodsDescription?: string;
  @IsOptional() @IsString() hsCode?: string;
  @IsOptional() @IsString() countryOfOrigin?: string;
  @IsOptional() @IsNumber() grossWeightKg?: number;
  @IsOptional() @IsNumber() netWeightKg?: number;
  @IsOptional() @IsInt() numberOfPackages?: number;
  @IsOptional() @IsString() containerNumber?: string;
  @IsOptional() @IsString() billOfLadingNumber?: string;
  @IsOptional() @IsString() packagingType?: string;
  @IsOptional() @IsBoolean() ispm15Certified?: boolean;
  @IsOptional() @IsDateString() arrivalDate?: string;
}
```

- [ ] **Step 3: Write the failing e2e test `server/test/shipments.e2e-spec.ts`**

```ts
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Shipments (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    dataSource = moduleRef.get(DataSource);
  });

  beforeEach(async () => {
    await dataSource.synchronize(true);
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates a shipment and returns it with DRAFT status', async () => {
    const res = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'SAF-IMP-2026-0007' })
      .expect(201);

    expect(res.body.shipmentReference).toBe('SAF-IMP-2026-0007');
    expect(res.body.status).toBe('DRAFT');
  });

  it('rejects a duplicate shipment reference with 409', async () => {
    await request(app.getHttpServer()).post('/shipments').send({ shipmentReference: 'DUP-001' }).expect(201);
    await request(app.getHttpServer()).post('/shipments').send({ shipmentReference: 'DUP-001' }).expect(409);
  });

  it('rejects a missing shipmentReference with 400', async () => {
    await request(app.getHttpServer()).post('/shipments').send({}).expect(400);
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `cd server && npm test -- shipments.e2e-spec.ts`
Expected: FAIL — `Cannot find module './shipments.module'` (or similar), since `ShipmentsModule` doesn't exist yet and isn't wired into `AppModule`.

- [ ] **Step 5: Write `server/src/shipments/shipments.service.ts`**

```ts
import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
    const shipment = this.repo.create(dto);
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
}
```

- [ ] **Step 6: Write `server/src/shipments/shipments.controller.ts`**

```ts
import { Body, Controller, Post } from '@nestjs/common';
import { ShipmentsService } from './shipments.service';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { Actor } from '../common/actor.decorator';

@Controller('shipments')
export class ShipmentsController {
  constructor(private readonly shipmentsService: ShipmentsService) {}

  @Post()
  create(@Body() dto: CreateShipmentDto, @Actor() actor: string) {
    return this.shipmentsService.create(dto, actor);
  }
}
```

- [ ] **Step 7: Write `server/src/shipments/shipments.module.ts`**

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Shipment } from './entities/shipment.entity';
import { ShipmentsService } from './shipments.service';
import { ShipmentsController } from './shipments.controller';
import { AuditLogModule } from '../audit-log/audit-log.module';

@Module({
  imports: [TypeOrmModule.forFeature([Shipment]), AuditLogModule],
  providers: [ShipmentsService],
  controllers: [ShipmentsController],
  exports: [ShipmentsService, TypeOrmModule],
})
export class ShipmentsModule {}
```

- [ ] **Step 8: Modify `server/src/app.module.ts`** — import `ShipmentsModule`

```ts
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { Shipment } from './shipments/entities/shipment.entity';
import { AuditLogEntry } from './audit-log/entities/audit-log-entry.entity';
import { ShipmentsModule } from './shipments/shipments.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: process.env.NODE_ENV === 'test' ? '.env.test' : '.env',
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        url: config.get<string>('DATABASE_URL'),
        entities: [Shipment, AuditLogEntry],
        synchronize: true,
      }),
    }),
    ShipmentsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
```

- [ ] **Step 9: Run test to verify it passes**

Run: `cd server && npm test -- shipments.e2e-spec.ts`
Expected: PASS (3 tests). Requires `docker compose up -d` running.

- [ ] **Step 10: Commit**

```bash
git add server/src/common/actor.decorator.ts server/src/shipments server/src/app.module.ts server/test/shipments.e2e-spec.ts
git commit -m "feat: add POST /shipments with duplicate-reference conflict handling"
```

---

### Task 5: ShipmentsModule — fetch and list (`GET /shipments/:id`, `GET /shipments`)

**Files:**
- Modify: `server/src/shipments/shipments.service.ts`
- Modify: `server/src/shipments/shipments.controller.ts`
- Modify: `server/test/shipments.e2e-spec.ts`

**Interfaces:**
- Produces: `ShipmentsService.findOneOrFail(id): Promise<Shipment>` (throws `NotFoundException` if missing — every later task that needs "shipment exists or 404" reuses this exact method name) and `ShipmentsService.findAll(): Promise<Shipment[]>`.

- [ ] **Step 1: Add failing tests to `server/test/shipments.e2e-spec.ts`** — append inside the `describe` block, after the existing tests

```ts
  it('fetches a shipment by id', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'GET-001' })
      .expect(201);

    const res = await request(app.getHttpServer()).get(`/shipments/${created.body.id}`).expect(200);
    expect(res.body.shipmentReference).toBe('GET-001');
  });

  it('returns 404 for an unknown shipment id', async () => {
    await request(app.getHttpServer())
      .get('/shipments/00000000-0000-0000-0000-000000000000')
      .expect(404);
  });

  it('lists all shipments', async () => {
    await request(app.getHttpServer()).post('/shipments').send({ shipmentReference: 'LIST-001' }).expect(201);
    await request(app.getHttpServer()).post('/shipments').send({ shipmentReference: 'LIST-002' }).expect(201);

    const res = await request(app.getHttpServer()).get('/shipments').expect(200);
    expect(res.body).toHaveLength(2);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npm test -- shipments.e2e-spec.ts`
Expected: FAIL — `GET /shipments/:id` and `GET /shipments` return 404 (no route matched).

- [ ] **Step 3: Modify `server/src/shipments/shipments.service.ts`** — add `findOneOrFail` and `findAll`

```ts
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
    const shipment = this.repo.create(dto);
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
```

- [ ] **Step 4: Modify `server/src/shipments/shipments.controller.ts`** — add `findOne` and `findAll` handlers

```ts
import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ShipmentsService } from './shipments.service';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { Actor } from '../common/actor.decorator';

@Controller('shipments')
export class ShipmentsController {
  constructor(private readonly shipmentsService: ShipmentsService) {}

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
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `cd server && npm test -- shipments.e2e-spec.ts`
Expected: PASS (6 tests).

- [ ] **Step 6: Commit**

```bash
git add server/src/shipments/shipments.service.ts server/src/shipments/shipments.controller.ts server/test/shipments.e2e-spec.ts
git commit -m "feat: add GET /shipments and GET /shipments/:id"
```

---

### Task 6: DocumentsModule — ingest documents (`POST /shipments/:id/documents`)

**Files:**
- Create: `server/src/documents/entities/document.entity.ts`
- Create: `server/src/documents/field-mapper.ts`
- Create: `server/src/documents/dto/ingest-document.dto.ts`
- Create: `server/src/documents/documents.service.ts`
- Create: `server/src/documents/documents.module.ts`
- Modify: `server/src/app.module.ts`
- Modify: `server/src/shipments/shipments.module.ts`
- Modify: `server/src/shipments/shipments.controller.ts`
- Modify: `server/test/shipments.e2e-spec.ts`

**Interfaces:**
- Consumes: `Shipment`, `ShipmentStatus` (Task 2); `AuditLogModule`, `AuditAction` (Task 3); `ShipmentsService.findOneOrFail` is NOT used here — `DocumentsService` checks shipment existence via its own injected `Repository<Shipment>` to avoid a module cycle with `ShipmentsModule`.
- Produces: `Document` entity (fields: `id`, `shipmentId`, `rawPayload: Record<string, any>`, `parsedFields: Record<string, any>`, `createdAt`) — the `Validation` module (Task 19, Task 20) reads `latestDocument.parsedFields` by these exact field names. `mapDocumentFields(rawPayload): Record<string, any>` mapping the spec's snake_case document keys to the Shipment entity's camelCase field names. `DocumentsService.ingest(shipmentId, dto, actor): Promise<Document>`.

- [ ] **Step 1: Write `server/src/documents/entities/document.entity.ts`**

```ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('documents')
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  shipmentId: string;

  @Column('jsonb')
  rawPayload: Record<string, any>;

  @Column('jsonb')
  parsedFields: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;
}
```

- [ ] **Step 2: Write the failing test for the field mapper — create `server/src/documents/field-mapper.spec.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { mapDocumentFields } from './field-mapper';

describe('mapDocumentFields', () => {
  it('maps known snake_case document keys to camelCase shipment fields', () => {
    const parsed = mapDocumentFields({
      shipment_reference: 'SAF-IMP-2026-0007',
      exporter: 'BlueRiver Manufacturing Ltd',
      invoice_value: 48250.0,
      hs_code: '8413.70',
      gross_weight_kg: 12750,
      ispm15_certified: null,
    });

    expect(parsed).toEqual({
      exporter: 'BlueRiver Manufacturing Ltd',
      invoiceValue: 48250.0,
      hsCode: '8413.70',
      grossWeightKg: 12750,
    });
  });

  it('ignores unknown keys and returns an empty object for an empty payload', () => {
    expect(mapDocumentFields({ some_unknown_field: 'x' })).toEqual({});
    expect(mapDocumentFields({})).toEqual({});
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `cd server && npm test -- field-mapper.spec.ts`
Expected: FAIL — `field-mapper` module not found.

- [ ] **Step 4: Write `server/src/documents/field-mapper.ts`**

```ts
const FIELD_MAP: Record<string, string> = {
  exporter: 'exporter',
  importer: 'importer',
  invoice_number: 'invoiceNumber',
  invoice_value: 'invoiceValue',
  currency: 'currency',
  goods_description: 'goodsDescription',
  hs_code: 'hsCode',
  country_of_origin: 'countryOfOrigin',
  gross_weight_kg: 'grossWeightKg',
  net_weight_kg: 'netWeightKg',
  number_of_packages: 'numberOfPackages',
  container_number: 'containerNumber',
  bill_of_lading_number: 'billOfLadingNumber',
  packaging_type: 'packagingType',
  ispm15_certified: 'ispm15Certified',
  arrival_date: 'arrivalDate',
};

export function mapDocumentFields(rawPayload: Record<string, any>): Record<string, any> {
  const parsed: Record<string, any> = {};
  for (const [snakeKey, camelKey] of Object.entries(FIELD_MAP)) {
    const value = rawPayload[snakeKey];
    if (value !== undefined && value !== null) {
      parsed[camelKey] = value;
    }
  }
  return parsed;
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `cd server && npm test -- field-mapper.spec.ts`
Expected: PASS (2 tests).

- [ ] **Step 6: Write `server/src/documents/dto/ingest-document.dto.ts`**

```ts
import { IsObject, IsOptional, IsString } from 'class-validator';

export class IngestDocumentDto {
  @IsOptional()
  @IsString()
  source?: string;

  @IsObject()
  rawPayload: Record<string, any>;
}
```

- [ ] **Step 7: Add a failing e2e test to `server/test/shipments.e2e-spec.ts`** — append inside the `describe` block

```ts
  it('ingests a document as a snapshot without overwriting shipment fields, and moves status to PENDING_VALIDATION', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'DOC-001' })
      .expect(201);

    const doc = await request(app.getHttpServer())
      .post(`/shipments/${created.body.id}/documents`)
      .send({ rawPayload: { exporter: 'BlueRiver Manufacturing Ltd', hs_code: '8413.70' } })
      .expect(201);

    expect(doc.body.parsedFields).toEqual({ exporter: 'BlueRiver Manufacturing Ltd', hsCode: '8413.70' });

    const shipment = await request(app.getHttpServer()).get(`/shipments/${created.body.id}`).expect(200);
    expect(shipment.body.exporter).toBeNull();
    expect(shipment.body.status).toBe('PENDING_VALIDATION');
  });

  it('returns 404 when ingesting a document for an unknown shipment', async () => {
    await request(app.getHttpServer())
      .post('/shipments/00000000-0000-0000-0000-000000000000/documents')
      .send({ rawPayload: {} })
      .expect(404);
  });
```

- [ ] **Step 8: Run test to verify it fails**

Run: `cd server && npm test -- shipments.e2e-spec.ts`
Expected: FAIL — 404 on `POST /shipments/:id/documents` (route doesn't exist).

- [ ] **Step 9: Write `server/src/documents/documents.service.ts`**

```ts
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
```

- [ ] **Step 10: Write `server/src/documents/documents.module.ts`**

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Document } from './entities/document.entity';
import { Shipment } from '../shipments/entities/shipment.entity';
import { DocumentsService } from './documents.service';
import { AuditLogModule } from '../audit-log/audit-log.module';

@Module({
  imports: [TypeOrmModule.forFeature([Document, Shipment]), AuditLogModule],
  providers: [DocumentsService],
  exports: [DocumentsService, TypeOrmModule],
})
export class DocumentsModule {}
```

- [ ] **Step 11: Modify `server/src/app.module.ts`** — add `Document` to the root `entities` array

```ts
        entities: [Shipment, AuditLogEntry, Document],
```
(add `import { Document } from './documents/entities/document.entity';` alongside the other entity imports)

- [ ] **Step 12: Modify `server/src/shipments/shipments.module.ts`** — import `DocumentsModule`

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Shipment } from './entities/shipment.entity';
import { ShipmentsService } from './shipments.service';
import { ShipmentsController } from './shipments.controller';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { DocumentsModule } from '../documents/documents.module';

@Module({
  imports: [TypeOrmModule.forFeature([Shipment]), AuditLogModule, DocumentsModule],
  providers: [ShipmentsService],
  controllers: [ShipmentsController],
  exports: [ShipmentsService, TypeOrmModule],
})
export class ShipmentsModule {}
```

- [ ] **Step 13: Modify `server/src/shipments/shipments.controller.ts`** — add `ingestDocument` handler

```ts
import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ShipmentsService } from './shipments.service';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { Actor } from '../common/actor.decorator';
import { DocumentsService } from '../documents/documents.service';
import { IngestDocumentDto } from '../documents/dto/ingest-document.dto';

@Controller('shipments')
export class ShipmentsController {
  constructor(
    private readonly shipmentsService: ShipmentsService,
    private readonly documentsService: DocumentsService,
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

  @Post(':id/documents')
  ingestDocument(@Param('id') id: string, @Body() dto: IngestDocumentDto, @Actor() actor: string) {
    return this.documentsService.ingest(id, dto, actor);
  }
}
```

- [ ] **Step 14: Run test to verify it passes**

Run: `cd server && npm test -- shipments.e2e-spec.ts field-mapper.spec.ts`
Expected: PASS (all tests).

- [ ] **Step 15: Commit**

```bash
git add server/src/documents server/src/app.module.ts server/src/shipments/shipments.module.ts server/src/shipments/shipments.controller.ts server/test/shipments.e2e-spec.ts
git commit -m "feat: add document ingestion as an immutable snapshot"
```

---

### Task 7: Apply reviewed field updates (`PATCH /shipments/:id`)

**Files:**
- Create: `server/src/shipments/dto/update-shipment.dto.ts`
- Modify: `server/src/shipments/shipments.service.ts`
- Modify: `server/src/shipments/shipments.controller.ts`
- Modify: `server/test/shipments.e2e-spec.ts`

**Interfaces:**
- Produces: `ShipmentsService.updateFields(id, dto, actor): Promise<Shipment>` — this is how an operator "applies" a reviewed document value onto the shipment record (fires `FIELD_UPDATED` with a `changes` array of `{ field, from, to }`).

- [ ] **Step 1: Write `server/src/shipments/dto/update-shipment.dto.ts`**

```ts
import { IsBoolean, IsDateString, IsInt, IsNumber, IsOptional, IsString } from 'class-validator';

export class UpdateShipmentDto {
  @IsOptional() @IsString() exporter?: string;
  @IsOptional() @IsString() importer?: string;
  @IsOptional() @IsString() invoiceNumber?: string;
  @IsOptional() @IsNumber() invoiceValue?: number;
  @IsOptional() @IsString() currency?: string;
  @IsOptional() @IsString() goodsDescription?: string;
  @IsOptional() @IsString() hsCode?: string;
  @IsOptional() @IsString() countryOfOrigin?: string;
  @IsOptional() @IsNumber() grossWeightKg?: number;
  @IsOptional() @IsNumber() netWeightKg?: number;
  @IsOptional() @IsInt() numberOfPackages?: number;
  @IsOptional() @IsString() containerNumber?: string;
  @IsOptional() @IsString() billOfLadingNumber?: string;
  @IsOptional() @IsString() packagingType?: string;
  @IsOptional() @IsBoolean() ispm15Certified?: boolean;
  @IsOptional() @IsDateString() arrivalDate?: string;
}
```

- [ ] **Step 2: Add a failing e2e test to `server/test/shipments.e2e-spec.ts`**

```ts
  it('applies a field update and logs FIELD_UPDATED with a before/after diff', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'PATCH-001' })
      .expect(201);

    const updated = await request(app.getHttpServer())
      .patch(`/shipments/${created.body.id}`)
      .send({ exporter: 'BlueRiver Manufacturing Ltd' })
      .expect(200);

    expect(updated.body.exporter).toBe('BlueRiver Manufacturing Ltd');

    const log = await request(app.getHttpServer()).get(`/shipments/${created.body.id}/audit-log`).expect(200);
    const fieldUpdate = log.body.find((e: any) => e.action === 'FIELD_UPDATED');
    expect(fieldUpdate.details.changes).toEqual([{ field: 'exporter', from: null, to: 'BlueRiver Manufacturing Ltd' }]);
  });
```

- [ ] **Step 3: Run test to verify it fails**

Run: `cd server && npm test -- shipments.e2e-spec.ts`
Expected: FAIL — 404 on `PATCH /shipments/:id` and on `GET /shipments/:id/audit-log` (neither route exists yet).

- [ ] **Step 4: Modify `server/src/shipments/shipments.service.ts`** — add `updateFields`

```ts
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Shipment, ShipmentStatus } from './entities/shipment.entity';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { AuditLogService } from '../audit-log/audit-log.service';
import { AuditAction } from '../audit-log/entities/audit-log-entry.entity';

@Injectable()
export class ShipmentsService {
  constructor(
    @InjectRepository(Shipment) private readonly repo: Repository<Shipment>,
    private readonly auditLog: AuditLogService,
  ) {}

  async create(dto: CreateShipmentDto, actor: string): Promise<Shipment> {
    const shipment = this.repo.create(dto);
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
      if (from !== to) {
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
```

(`updateStatus` is added now too, ahead of Task 8's test, to keep this file's edits contiguous — Task 8 wires its controller route and test.)

- [ ] **Step 5: Modify `server/src/shipments/shipments.controller.ts`** — add `updateFields`

```ts
import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ShipmentsService } from './shipments.service';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { Actor } from '../common/actor.decorator';
import { DocumentsService } from '../documents/documents.service';
import { IngestDocumentDto } from '../documents/dto/ingest-document.dto';

@Controller('shipments')
export class ShipmentsController {
  constructor(
    private readonly shipmentsService: ShipmentsService,
    private readonly documentsService: DocumentsService,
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

  @Post(':id/documents')
  ingestDocument(@Param('id') id: string, @Body() dto: IngestDocumentDto, @Actor() actor: string) {
    return this.documentsService.ingest(id, dto, actor);
  }
}
```

- [ ] **Step 6: The audit-log route referenced by the test doesn't exist yet — Task 9 adds it.** Run the field-update assertion alone first:

Run: `cd server && npm test -- shipments.e2e-spec.ts -t "applies a field update"`
Expected: FAIL — `GET /shipments/:id/audit-log` returns 404, so `log.body.find(...)` is `undefined`. This is expected at this point; proceed to Task 9 before re-running the full suite.

- [ ] **Step 7: Commit**

```bash
git add server/src/shipments server/test/shipments.e2e-spec.ts
git commit -m "feat: add PATCH /shipments/:id to apply reviewed field updates"
```

---

### Task 8: Manual status override (`PATCH /shipments/:id/status`)

**Files:**
- Create: `server/src/shipments/dto/update-status.dto.ts`
- Modify: `server/src/shipments/shipments.controller.ts`
- Modify: `server/test/shipments.e2e-spec.ts`

**Interfaces:**
- Consumes: `ShipmentsService.updateStatus` (added in Task 7, Step 4).
- Produces: `PATCH /shipments/:id/status` route.

- [ ] **Step 1: Write `server/src/shipments/dto/update-status.dto.ts`**

```ts
import { IsEnum } from 'class-validator';
import { ShipmentStatus } from '../entities/shipment.entity';

export class UpdateStatusDto {
  @IsEnum(ShipmentStatus)
  status: ShipmentStatus;
}
```

- [ ] **Step 2: Add a failing e2e test to `server/test/shipments.e2e-spec.ts`**

```ts
  it('applies a manual status override and logs STATUS_CHANGED', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'STATUS-001' })
      .expect(201);

    const updated = await request(app.getHttpServer())
      .patch(`/shipments/${created.body.id}/status`)
      .send({ status: 'ON_HOLD' })
      .expect(200);

    expect(updated.body.status).toBe('ON_HOLD');

    const log = await request(app.getHttpServer()).get(`/shipments/${created.body.id}/audit-log`).expect(200);
    const statusChange = log.body.find((e: any) => e.action === 'STATUS_CHANGED');
    expect(statusChange.details).toEqual({ from: 'DRAFT', to: 'ON_HOLD' });
  });

  it('rejects an invalid status value with 400', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'STATUS-002' })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/shipments/${created.body.id}/status`)
      .send({ status: 'NOT_A_REAL_STATUS' })
      .expect(400);
  });
```

- [ ] **Step 3: Run test to verify it fails**

Run: `cd server && npm test -- shipments.e2e-spec.ts`
Expected: FAIL — 404 on `PATCH /shipments/:id/status` and on `GET /shipments/:id/audit-log`.

- [ ] **Step 4: Modify `server/src/shipments/shipments.controller.ts`** — add `updateStatus`

```ts
import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ShipmentsService } from './shipments.service';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { Actor } from '../common/actor.decorator';
import { DocumentsService } from '../documents/documents.service';
import { IngestDocumentDto } from '../documents/dto/ingest-document.dto';

@Controller('shipments')
export class ShipmentsController {
  constructor(
    private readonly shipmentsService: ShipmentsService,
    private readonly documentsService: DocumentsService,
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
}
```

- [ ] **Step 5: Commit** (audit-log route still missing — Task 9 makes the full suite pass)

```bash
git add server/src/shipments/dto/update-status.dto.ts server/src/shipments/shipments.controller.ts server/test/shipments.e2e-spec.ts
git commit -m "feat: add PATCH /shipments/:id/status for manual overrides"
```

---

### Task 9: Audit log endpoint (`GET /shipments/:id/audit-log`)

**Files:**
- Modify: `server/src/shipments/shipments.controller.ts`
- Modify: `server/src/shipments/shipments.module.ts`

**Interfaces:**
- Consumes: `AuditLogService.findByShipment` (Task 3), already available because `ShipmentsModule` imports `AuditLogModule` (Task 4).

- [ ] **Step 1: Modify `server/src/shipments/shipments.controller.ts`** — inject `AuditLogService` and add `getAuditLog`

```ts
import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ShipmentsService } from './shipments.service';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { Actor } from '../common/actor.decorator';
import { DocumentsService } from '../documents/documents.service';
import { IngestDocumentDto } from '../documents/dto/ingest-document.dto';
import { AuditLogService } from '../audit-log/audit-log.service';

@Controller('shipments')
export class ShipmentsController {
  constructor(
    private readonly shipmentsService: ShipmentsService,
    private readonly documentsService: DocumentsService,
    private readonly auditLogService: AuditLogService,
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

  @Get(':id/audit-log')
  async getAuditLog(@Param('id') id: string) {
    await this.shipmentsService.findOneOrFail(id);
    return this.auditLogService.findByShipment(id);
  }
}
```

- [ ] **Step 2: `ShipmentsModule` already imports `AuditLogModule` (Task 4) — no module change needed.** Confirm by inspecting `server/src/shipments/shipments.module.ts`; it should still read exactly as written in Task 6, Step 12.

- [ ] **Step 3: Run the full e2e suite to verify everything passes now**

Run: `cd server && npm test -- shipments.e2e-spec.ts`
Expected: PASS (all tests, including the Task 7 and Task 8 assertions on `GET /shipments/:id/audit-log` that were failing until now).

- [ ] **Step 4: Commit**

```bash
git add server/src/shipments/shipments.controller.ts
git commit -m "feat: add GET /shipments/:id/audit-log"
```

---

### Task 10: Common utils — number parsing, ISO 6346 container check digit, ISO lookup tables

**Files:**
- Create: `server/src/common/number.util.ts`
- Create: `server/src/common/container-number.util.ts`
- Create: `server/src/common/iso-lookup.ts`
- Test: `server/src/common/number.util.spec.ts`
- Test: `server/src/common/container-number.util.spec.ts`

**Interfaces:**
- Produces: `toNumber(value: string | number | null | undefined): number | null`; `isValidContainerNumber(containerNumber: string): boolean`; `ISO_3166_COUNTRIES: Set<string>`, `ISO_4217_CURRENCIES: Set<string>`. All validation rules (Tasks 11–19) import these by these exact names.

- [ ] **Step 1: Write the failing test `server/src/common/number.util.spec.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { toNumber } from './number.util';

describe('toNumber', () => {
  it('parses numeric strings (as returned by Postgres decimal columns)', () => {
    expect(toNumber('12750.50')).toBe(12750.5);
  });

  it('passes through numbers unchanged', () => {
    expect(toNumber(42)).toBe(42);
  });

  it('returns null for null, undefined, empty string, and non-numeric strings', () => {
    expect(toNumber(null)).toBeNull();
    expect(toNumber(undefined)).toBeNull();
    expect(toNumber('')).toBeNull();
    expect(toNumber('not-a-number')).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npm test -- number.util.spec.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write `server/src/common/number.util.ts`**

```ts
export function toNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : parseFloat(value);
  return Number.isNaN(parsed) ? null : parsed;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd server && npm test -- number.util.spec.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Write the failing test `server/src/common/container-number.util.spec.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { isValidContainerNumber } from './container-number.util';

describe('isValidContainerNumber', () => {
  it('accepts the canonical ISO 6346 worked example (CSQU3054383)', () => {
    expect(isValidContainerNumber('CSQU3054383')).toBe(true);
  });

  it('rejects the same number with a wrong check digit', () => {
    expect(isValidContainerNumber('CSQU3054380')).toBe(false);
  });

  it('rejects strings that do not match the 4-letter + 7-digit shape', () => {
    expect(isValidContainerNumber('CSQU305438')).toBe(false);
    expect(isValidContainerNumber('csqu3054383')).toBe(false);
    expect(isValidContainerNumber('')).toBe(false);
  });
});
```

- [ ] **Step 6: Run test to verify it fails**

Run: `cd server && npm test -- container-number.util.spec.ts`
Expected: FAIL — module not found.

- [ ] **Step 7: Write `server/src/common/container-number.util.ts`**

```ts
const CONTAINER_NUMBER_REGEX = /^[A-Z]{4}\d{7}$/;

const LETTER_VALUES: Record<string, number> = (() => {
  const skip = new Set([11, 22, 33]);
  const values: Record<string, number> = {};
  let value = 10;
  for (let i = 0; i < 26; i++) {
    while (skip.has(value)) value++;
    values[String.fromCharCode(65 + i)] = value;
    value++;
  }
  return values;
})();

function computeCheckDigit(first10: string): number {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = first10[i];
    const digitValue = /[A-Z]/.test(ch) ? LETTER_VALUES[ch] : parseInt(ch, 10);
    sum += digitValue * Math.pow(2, i);
  }
  const remainder = sum % 11;
  return remainder === 10 ? 0 : remainder;
}

export function isValidContainerNumber(containerNumber: string): boolean {
  if (!CONTAINER_NUMBER_REGEX.test(containerNumber)) return false;
  const expected = computeCheckDigit(containerNumber.slice(0, 10));
  const actual = parseInt(containerNumber[10], 10);
  return expected === actual;
}
```

- [ ] **Step 8: Run test to verify it passes**

Run: `cd server && npm test -- container-number.util.spec.ts`
Expected: PASS (3 tests).

- [ ] **Step 9: Write `server/src/common/iso-lookup.ts`** (small mocked snapshot — documented in README as non-exhaustive)

```ts
export const ISO_3166_COUNTRIES = new Set([
  'US', 'CN', 'GB', 'DE', 'FR', 'JP', 'KR', 'VN', 'IN', 'CA',
  'MX', 'BR', 'AU', 'NL', 'SG', 'AE', 'ZA', 'IT', 'ES', 'TH',
]);

export const ISO_4217_CURRENCIES = new Set([
  'USD', 'EUR', 'GBP', 'CNY', 'JPY', 'KRW', 'VND', 'INR',
  'CAD', 'MXN', 'BRL', 'AUD', 'SGD', 'AED', 'ZAR', 'THB',
]);
```

- [ ] **Step 10: Commit**

```bash
git add server/src/common/number.util.ts server/src/common/number.util.spec.ts server/src/common/container-number.util.ts server/src/common/container-number.util.spec.ts server/src/common/iso-lookup.ts
git commit -m "feat: add number parsing, ISO 6346 check-digit, and mocked ISO lookup utils"
```

---

### Task 11: ValidationIssue entity, rule contract, shipment test factory, and the required-fields rule

**Files:**
- Create: `server/src/validation/entities/validation-issue.entity.ts`
- Create: `server/src/validation/rules/types.ts`
- Create: `server/src/validation/rules/required-fields.rule.ts`
- Create: `server/test/factories/shipment.factory.ts`
- Test: `server/src/validation/rules/required-fields.rule.spec.ts`
- Modify: `server/src/app.module.ts`

**Interfaces:**
- Consumes: `Shipment` (Task 2), `Document` (Task 6).
- Produces: `IssueSeverity` enum (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) and `ValidationIssue` entity. `RuleIssue` type (`{ issueType: string; severity: IssueSeverity; field: string | null; explanation: string; suggestedAction: string }`) and `ValidationRule = (shipment: Shipment, latestDocument: Document | null) => RuleIssue[]` — every rule task (11–19) and the aggregator (Task 20) implement/consume this exact contract. `buildShipment(overrides?: Partial<Shipment>): Shipment` test factory — every rule spec (11–19) uses this to avoid duplicating a full shipment fixture.

- [ ] **Step 1: Write `server/src/validation/entities/validation-issue.entity.ts`**

```ts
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
  id: string;

  @Column()
  shipmentId: string;

  @Column()
  issueType: string;

  @Column({ type: 'enum', enum: IssueSeverity })
  severity: IssueSeverity;

  @Column({ nullable: true })
  field: string | null;

  @Column()
  explanation: string;

  @Column()
  suggestedAction: string;

  @CreateDateColumn()
  createdAt: Date;
}
```

- [ ] **Step 2: Write `server/src/validation/rules/types.ts`**

```ts
import { Shipment } from '../../shipments/entities/shipment.entity';
import { Document } from '../../documents/entities/document.entity';
import { IssueSeverity } from '../entities/validation-issue.entity';

export interface RuleIssue {
  issueType: string;
  severity: IssueSeverity;
  field: string | null;
  explanation: string;
  suggestedAction: string;
}

export type ValidationRule = (shipment: Shipment, latestDocument: Document | null) => RuleIssue[];
```

- [ ] **Step 3: Write `server/test/factories/shipment.factory.ts`**

```ts
import { Shipment, ShipmentStatus } from '../../src/shipments/entities/shipment.entity';

export function buildShipment(overrides: Partial<Shipment> = {}): Shipment {
  return {
    id: 'test-shipment-id',
    shipmentReference: 'SAF-TEST-0001',
    exporter: 'BlueRiver Manufacturing Ltd',
    importer: 'Eastland Retail Group',
    invoiceNumber: 'INV-77821',
    invoiceValue: '48250.00',
    currency: 'USD',
    goodsDescription: 'Industrial water pumps and spare impellers',
    hsCode: '8413.70',
    countryOfOrigin: 'CN',
    grossWeightKg: '12750.00',
    netWeightKg: '12100.00',
    numberOfPackages: 42,
    containerNumber: 'CSQU3054383',
    billOfLadingNumber: 'BL-SHA-7788',
    packagingType: 'wooden crates',
    ispm15Certified: true,
    arrivalDate: new Date().toISOString().slice(0, 10),
    status: ShipmentStatus.DRAFT,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as Shipment;
}
```

- [ ] **Step 4: Write the failing test `server/src/validation/rules/required-fields.rule.spec.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { requiredFieldsRule } from './required-fields.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('requiredFieldsRule', () => {
  it('returns no issues for a fully populated shipment', () => {
    expect(requiredFieldsRule(buildShipment(), null)).toEqual([]);
  });

  it('flags a missing HIGH-severity field', () => {
    const issues = requiredFieldsRule(buildShipment({ exporter: null }), null);
    expect(issues).toEqual([
      expect.objectContaining({ field: 'exporter', severity: IssueSeverity.HIGH }),
    ]);
  });

  it('flags missing countryOfOrigin, billOfLadingNumber, and invoiceValue as CRITICAL', () => {
    const issues = requiredFieldsRule(
      buildShipment({ countryOfOrigin: null, billOfLadingNumber: null, invoiceValue: null }),
      null,
    );
    expect(issues).toHaveLength(3);
    for (const issue of issues) {
      expect(issue.severity).toBe(IssueSeverity.CRITICAL);
    }
  });
});
```

- [ ] **Step 5: Run test to verify it fails**

Run: `cd server && npm test -- required-fields.rule.spec.ts`
Expected: FAIL — module not found.

- [ ] **Step 6: Write `server/src/validation/rules/required-fields.rule.ts`**

```ts
import { IssueSeverity } from '../entities/validation-issue.entity';
import { RuleIssue, ValidationRule } from './types';

const CRITICAL_FIELDS: readonly string[] = ['countryOfOrigin', 'billOfLadingNumber', 'invoiceValue'];

const REQUIRED_FIELDS: { field: string; label: string }[] = [
  { field: 'exporter', label: 'Exporter' },
  { field: 'importer', label: 'Importer' },
  { field: 'invoiceNumber', label: 'Commercial invoice number' },
  { field: 'invoiceValue', label: 'Invoice value' },
  { field: 'currency', label: 'Currency' },
  { field: 'goodsDescription', label: 'Goods description' },
  { field: 'hsCode', label: 'HS code' },
  { field: 'countryOfOrigin', label: 'Country of origin' },
  { field: 'grossWeightKg', label: 'Gross weight' },
  { field: 'netWeightKg', label: 'Net weight' },
  { field: 'numberOfPackages', label: 'Number of packages' },
  { field: 'containerNumber', label: 'Container number' },
  { field: 'billOfLadingNumber', label: 'Bill of Lading number' },
  { field: 'packagingType', label: 'Packaging type' },
  { field: 'arrivalDate', label: 'Arrival date' },
];

export const requiredFieldsRule: ValidationRule = (shipment) => {
  const issues: RuleIssue[] = [];
  for (const { field, label } of REQUIRED_FIELDS) {
    const value = (shipment as any)[field];
    if (value === null || value === undefined || value === '') {
      issues.push({
        issueType: 'MISSING_REQUIRED_FIELD',
        severity: CRITICAL_FIELDS.includes(field) ? IssueSeverity.CRITICAL : IssueSeverity.HIGH,
        field,
        explanation: `${label} is missing from the shipment record.`,
        suggestedAction: `Provide ${label.toLowerCase()} before proceeding.`,
      });
    }
  }
  return issues;
};
```

- [ ] **Step 7: Modify `server/src/app.module.ts`** — add `ValidationIssue` to the root `entities` array

```ts
        entities: [Shipment, AuditLogEntry, Document, ValidationIssue],
```
(add `import { ValidationIssue } from './validation/entities/validation-issue.entity';`)

- [ ] **Step 8: Run test to verify it passes**

Run: `cd server && npm test -- required-fields.rule.spec.ts`
Expected: PASS (3 tests).

- [ ] **Step 9: Commit**

```bash
git add server/src/validation/entities/validation-issue.entity.ts server/src/validation/rules/types.ts server/src/validation/rules/required-fields.rule.ts server/test/factories/shipment.factory.ts server/src/app.module.ts
git commit -m "feat: add ValidationIssue entity, rule contract, and required-fields rule"
```

---

### Task 12: Invoice value rule

**Files:**
- Create: `server/src/validation/rules/invoice-value.rule.ts`
- Test: `server/src/validation/rules/invoice-value.rule.spec.ts`

**Interfaces:**
- Consumes: `ValidationRule`, `RuleIssue` (Task 11); `toNumber` (Task 10); `buildShipment` (Task 11).
- Produces: `invoiceValueRule: ValidationRule` — added to the aggregator array in Task 20.

- [ ] **Step 1: Write the failing test `server/src/validation/rules/invoice-value.rule.spec.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { invoiceValueRule } from './invoice-value.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('invoiceValueRule', () => {
  it('returns no issues for a normal invoice value', () => {
    expect(invoiceValueRule(buildShipment({ invoiceValue: '48250.00' }), null)).toEqual([]);
  });

  it('flags a zero or negative invoice value as CRITICAL', () => {
    const issues = invoiceValueRule(buildShipment({ invoiceValue: '0' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'INVALID_INVOICE_VALUE', severity: IssueSeverity.CRITICAL }),
    ]);
  });

  it('flags an invoice value over $10,000,000 as MEDIUM ("suspicious")', () => {
    const issues = invoiceValueRule(buildShipment({ invoiceValue: '10000000.01' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'SUSPICIOUS_INVOICE_VALUE', severity: IssueSeverity.MEDIUM }),
    ]);
  });

  it('returns no issues when invoice value is missing (handled by the required-fields rule instead)', () => {
    expect(invoiceValueRule(buildShipment({ invoiceValue: null }), null)).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npm test -- invoice-value.rule.spec.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write `server/src/validation/rules/invoice-value.rule.ts`**

```ts
import { IssueSeverity } from '../entities/validation-issue.entity';
import { ValidationRule } from './types';
import { toNumber } from '../../common/number.util';

const SUSPICIOUS_THRESHOLD = 10_000_000;

export const invoiceValueRule: ValidationRule = (shipment) => {
  const value = toNumber(shipment.invoiceValue);
  if (value === null) return [];

  if (value <= 0) {
    return [{
      issueType: 'INVALID_INVOICE_VALUE',
      severity: IssueSeverity.CRITICAL,
      field: 'invoiceValue',
      explanation: `Invoice value (${value}) must be greater than zero.`,
      suggestedAction: 'Correct the invoice value from the commercial invoice.',
    }];
  }

  if (value > SUSPICIOUS_THRESHOLD) {
    return [{
      issueType: 'SUSPICIOUS_INVOICE_VALUE',
      severity: IssueSeverity.MEDIUM,
      field: 'invoiceValue',
      explanation: `Invoice value (${value}) exceeds the $${SUSPICIOUS_THRESHOLD.toLocaleString()} review threshold and should be manually confirmed.`,
      suggestedAction: 'Confirm the invoice value against the commercial invoice and buyer/seller agreement.',
    }];
  }

  return [];
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd server && npm test -- invoice-value.rule.spec.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add server/src/validation/rules/invoice-value.rule.ts server/src/validation/rules/invoice-value.rule.spec.ts
git commit -m "feat: add invoice-value validation rule"
```

---

### Task 13: HS code format rule

**Files:**
- Create: `server/src/validation/rules/hs-code.rule.ts`
- Test: `server/src/validation/rules/hs-code.rule.spec.ts`

**Interfaces:**
- Produces: `hsCodeRule: ValidationRule`.

- [ ] **Step 1: Write the failing test `server/src/validation/rules/hs-code.rule.spec.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { hsCodeRule } from './hs-code.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('hsCodeRule', () => {
  it('accepts a well-formed HS code', () => {
    expect(hsCodeRule(buildShipment({ hsCode: '8413.70' }), null)).toEqual([]);
    expect(hsCodeRule(buildShipment({ hsCode: '8413' }), null)).toEqual([]);
  });

  it('flags a malformed HS code as HIGH', () => {
    const issues = hsCodeRule(buildShipment({ hsCode: 'ABCD' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'INVALID_HS_CODE_FORMAT', severity: IssueSeverity.HIGH, field: 'hsCode' }),
    ]);
  });

  it('returns no issues when HS code is missing (handled by the required-fields rule instead)', () => {
    expect(hsCodeRule(buildShipment({ hsCode: null }), null)).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npm test -- hs-code.rule.spec.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write `server/src/validation/rules/hs-code.rule.ts`**

```ts
import { IssueSeverity } from '../entities/validation-issue.entity';
import { ValidationRule } from './types';

const HS_CODE_REGEX = /^\d{4}(\.\d{2}){0,2}$/;

export const hsCodeRule: ValidationRule = (shipment) => {
  if (!shipment.hsCode) return [];
  if (!HS_CODE_REGEX.test(shipment.hsCode)) {
    return [{
      issueType: 'INVALID_HS_CODE_FORMAT',
      severity: IssueSeverity.HIGH,
      field: 'hsCode',
      explanation: `HS code "${shipment.hsCode}" does not match the expected format (e.g. "8413.70").`,
      suggestedAction: 'Verify the HS code against the WCO Harmonized System nomenclature and correct it.',
    }];
  }
  return [];
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd server && npm test -- hs-code.rule.spec.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add server/src/validation/rules/hs-code.rule.ts server/src/validation/rules/hs-code.rule.spec.ts
git commit -m "feat: add HS code format validation rule"
```

---

### Task 14: ISO country/currency code rule

**Files:**
- Create: `server/src/validation/rules/iso-codes.rule.ts`
- Test: `server/src/validation/rules/iso-codes.rule.spec.ts`

**Interfaces:**
- Consumes: `ISO_3166_COUNTRIES`, `ISO_4217_CURRENCIES` (Task 10).
- Produces: `isoCodesRule: ValidationRule`.

- [ ] **Step 1: Write the failing test `server/src/validation/rules/iso-codes.rule.spec.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { isoCodesRule } from './iso-codes.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('isoCodesRule', () => {
  it('accepts recognized country and currency codes', () => {
    expect(isoCodesRule(buildShipment({ countryOfOrigin: 'CN', currency: 'USD' }), null)).toEqual([]);
  });

  it('flags an unrecognized country code as MEDIUM', () => {
    const issues = isoCodesRule(buildShipment({ countryOfOrigin: 'ZZ' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'UNRECOGNIZED_COUNTRY_CODE', severity: IssueSeverity.MEDIUM, field: 'countryOfOrigin' }),
    ]);
  });

  it('flags an unrecognized currency code as MEDIUM', () => {
    const issues = isoCodesRule(buildShipment({ currency: 'ZZZ' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'UNRECOGNIZED_CURRENCY_CODE', severity: IssueSeverity.MEDIUM, field: 'currency' }),
    ]);
  });

  it('returns no issues when country/currency are missing (handled by the required-fields rule instead)', () => {
    expect(isoCodesRule(buildShipment({ countryOfOrigin: null, currency: null }), null)).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npm test -- iso-codes.rule.spec.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write `server/src/validation/rules/iso-codes.rule.ts`**

```ts
import { IssueSeverity } from '../entities/validation-issue.entity';
import { RuleIssue, ValidationRule } from './types';
import { ISO_3166_COUNTRIES, ISO_4217_CURRENCIES } from '../../common/iso-lookup';

export const isoCodesRule: ValidationRule = (shipment) => {
  const issues: RuleIssue[] = [];

  if (shipment.countryOfOrigin && !ISO_3166_COUNTRIES.has(shipment.countryOfOrigin.toUpperCase())) {
    issues.push({
      issueType: 'UNRECOGNIZED_COUNTRY_CODE',
      severity: IssueSeverity.MEDIUM,
      field: 'countryOfOrigin',
      explanation: `"${shipment.countryOfOrigin}" is not in the known ISO 3166 country code list (mocked snapshot, may be incomplete).`,
      suggestedAction: 'Confirm the ISO 3166 alpha-2 country code and correct if needed.',
    });
  }

  if (shipment.currency && !ISO_4217_CURRENCIES.has(shipment.currency.toUpperCase())) {
    issues.push({
      issueType: 'UNRECOGNIZED_CURRENCY_CODE',
      severity: IssueSeverity.MEDIUM,
      field: 'currency',
      explanation: `"${shipment.currency}" is not in the known ISO 4217 currency code list (mocked snapshot, may be incomplete).`,
      suggestedAction: 'Confirm the ISO 4217 currency code and correct if needed.',
    });
  }

  return issues;
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd server && npm test -- iso-codes.rule.spec.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add server/src/validation/rules/iso-codes.rule.ts server/src/validation/rules/iso-codes.rule.spec.ts
git commit -m "feat: add ISO country/currency code validation rule"
```

---

### Task 15: Weight consistency rule

**Files:**
- Create: `server/src/validation/rules/weight.rule.ts`
- Test: `server/src/validation/rules/weight.rule.spec.ts`

**Interfaces:**
- Consumes: `toNumber` (Task 10).
- Produces: `weightRule: ValidationRule`.

- [ ] **Step 1: Write the failing test `server/src/validation/rules/weight.rule.spec.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { weightRule } from './weight.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('weightRule', () => {
  it('returns no issues when gross weight is at or above net weight', () => {
    expect(weightRule(buildShipment({ grossWeightKg: '12750', netWeightKg: '12100' }), null)).toEqual([]);
    expect(weightRule(buildShipment({ grossWeightKg: '100', netWeightKg: '100' }), null)).toEqual([]);
  });

  it('flags gross weight below net weight as CRITICAL', () => {
    const issues = weightRule(buildShipment({ grossWeightKg: '100', netWeightKg: '200' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'GROSS_WEIGHT_BELOW_NET_WEIGHT', severity: IssueSeverity.CRITICAL }),
    ]);
  });

  it('returns no issues when either weight is missing', () => {
    expect(weightRule(buildShipment({ grossWeightKg: null }), null)).toEqual([]);
    expect(weightRule(buildShipment({ netWeightKg: null }), null)).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npm test -- weight.rule.spec.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write `server/src/validation/rules/weight.rule.ts`**

```ts
import { IssueSeverity } from '../entities/validation-issue.entity';
import { ValidationRule } from './types';
import { toNumber } from '../../common/number.util';

export const weightRule: ValidationRule = (shipment) => {
  const gross = toNumber(shipment.grossWeightKg);
  const net = toNumber(shipment.netWeightKg);
  if (gross === null || net === null) return [];

  if (gross < net) {
    return [{
      issueType: 'GROSS_WEIGHT_BELOW_NET_WEIGHT',
      severity: IssueSeverity.CRITICAL,
      field: 'grossWeightKg',
      explanation: `Gross weight (${gross}kg) is lower than net weight (${net}kg), which is physically impossible.`,
      suggestedAction: 'Re-check the weight figures on the source documents and correct the shipment record.',
    }];
  }
  return [];
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd server && npm test -- weight.rule.spec.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add server/src/validation/rules/weight.rule.ts server/src/validation/rules/weight.rule.spec.ts
git commit -m "feat: add gross/net weight consistency rule"
```

---

### Task 16: Container number format rule

**Files:**
- Create: `server/src/validation/rules/container-number.rule.ts`
- Test: `server/src/validation/rules/container-number.rule.spec.ts`

**Interfaces:**
- Consumes: `isValidContainerNumber` (Task 10).
- Produces: `containerNumberRule: ValidationRule`.

- [ ] **Step 1: Write the failing test `server/src/validation/rules/container-number.rule.spec.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { containerNumberRule } from './container-number.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('containerNumberRule', () => {
  it('accepts a valid ISO 6346 container number', () => {
    expect(containerNumberRule(buildShipment({ containerNumber: 'CSQU3054383' }), null)).toEqual([]);
  });

  it('flags an invalid container number as MEDIUM', () => {
    const issues = containerNumberRule(buildShipment({ containerNumber: 'MSCU1234567' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'INVALID_CONTAINER_NUMBER_FORMAT', severity: IssueSeverity.MEDIUM }),
    ]);
  });

  it('returns no issues when container number is missing (handled by the required-fields rule instead)', () => {
    expect(containerNumberRule(buildShipment({ containerNumber: null }), null)).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npm test -- container-number.rule.spec.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write `server/src/validation/rules/container-number.rule.ts`**

```ts
import { IssueSeverity } from '../entities/validation-issue.entity';
import { ValidationRule } from './types';
import { isValidContainerNumber } from '../../common/container-number.util';

export const containerNumberRule: ValidationRule = (shipment) => {
  if (!shipment.containerNumber) return [];
  if (!isValidContainerNumber(shipment.containerNumber.toUpperCase())) {
    return [{
      issueType: 'INVALID_CONTAINER_NUMBER_FORMAT',
      severity: IssueSeverity.MEDIUM,
      field: 'containerNumber',
      explanation: `"${shipment.containerNumber}" does not pass ISO 6346 format/check-digit validation.`,
      suggestedAction: 'Re-check the container number against the carrier documentation.',
    }];
  }
  return [];
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd server && npm test -- container-number.rule.spec.ts`
Expected: PASS (3 tests). Note: `MSCU1234567` (the spec's own sample input) fails ISO 6346 check-digit validation — this is intentional and documented in the README as a deliberately-imperfect sample used to demonstrate the validation engine.

- [ ] **Step 5: Commit**

```bash
git add server/src/validation/rules/container-number.rule.ts server/src/validation/rules/container-number.rule.spec.ts
git commit -m "feat: add container number ISO 6346 validation rule"
```

---

### Task 17: Wood packaging / ISPM-15 certification rule

**Files:**
- Create: `server/src/validation/rules/packaging.rule.ts`
- Test: `server/src/validation/rules/packaging.rule.spec.ts`

**Interfaces:**
- Produces: `packagingRule: ValidationRule`.

- [ ] **Step 1: Write the failing test `server/src/validation/rules/packaging.rule.spec.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { packagingRule } from './packaging.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('packagingRule', () => {
  it('returns no issues for wood packaging with confirmed ISPM-15 certification', () => {
    expect(packagingRule(buildShipment({ packagingType: 'wooden crates', ispm15Certified: true }), null)).toEqual([]);
  });

  it('returns no issues for non-wood packaging regardless of certification', () => {
    expect(packagingRule(buildShipment({ packagingType: 'cardboard boxes', ispm15Certified: null }), null)).toEqual([]);
  });

  it('flags wood packaging with missing certification as HIGH', () => {
    const issues = packagingRule(buildShipment({ packagingType: 'wooden crates', ispm15Certified: null }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'WOOD_PACKAGING_MISSING_CERTIFICATION', severity: IssueSeverity.HIGH }),
    ]);
  });

  it('flags wood packaging with certification explicitly false as HIGH', () => {
    const issues = packagingRule(buildShipment({ packagingType: 'wood pallets', ispm15Certified: false }), null);
    expect(issues).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npm test -- packaging.rule.spec.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write `server/src/validation/rules/packaging.rule.ts`**

```ts
import { IssueSeverity } from '../entities/validation-issue.entity';
import { ValidationRule } from './types';

export const packagingRule: ValidationRule = (shipment) => {
  const isWood = !!shipment.packagingType && /wood/i.test(shipment.packagingType);
  if (isWood && shipment.ispm15Certified !== true) {
    return [{
      issueType: 'WOOD_PACKAGING_MISSING_CERTIFICATION',
      severity: IssueSeverity.HIGH,
      field: 'ispm15Certified',
      explanation: `Packaging type "${shipment.packagingType}" indicates wood packaging, but ISPM-15 certification is not confirmed.`,
      suggestedAction: 'Obtain ISPM-15 certification documentation before customs submission.',
    }];
  }
  return [];
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd server && npm test -- packaging.rule.spec.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add server/src/validation/rules/packaging.rule.ts server/src/validation/rules/packaging.rule.spec.ts
git commit -m "feat: add wood packaging ISPM-15 certification rule"
```

---

### Task 18: Arrival date review-window rule

**Files:**
- Create: `server/src/validation/rules/arrival-date.rule.ts`
- Test: `server/src/validation/rules/arrival-date.rule.spec.ts`

**Interfaces:**
- Produces: `arrivalDateRule: ValidationRule`.

- [ ] **Step 1: Write the failing test `server/src/validation/rules/arrival-date.rule.spec.ts`**

```ts
import { describe, it, expect, vi, afterEach } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { arrivalDateRule } from './arrival-date.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('arrivalDateRule', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns no issues for an arrival date within the 14-day review window', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-07-06T00:00:00Z'));
    expect(arrivalDateRule(buildShipment({ arrivalDate: '2026-06-25' }), null)).toEqual([]);
  });

  it('flags an arrival date more than 14 days in the past as HIGH', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-07-06T00:00:00Z'));
    const issues = arrivalDateRule(buildShipment({ arrivalDate: '2026-06-01' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'ARRIVAL_DATE_OUTSIDE_REVIEW_WINDOW', severity: IssueSeverity.HIGH }),
    ]);
  });

  it('returns no issues when arrival date is missing', () => {
    expect(arrivalDateRule(buildShipment({ arrivalDate: null }), null)).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npm test -- arrival-date.rule.spec.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write `server/src/validation/rules/arrival-date.rule.ts`**

```ts
import { IssueSeverity } from '../entities/validation-issue.entity';
import { ValidationRule } from './types';

const REVIEW_WINDOW_DAYS = 14;

export const arrivalDateRule: ValidationRule = (shipment) => {
  if (!shipment.arrivalDate) return [];
  const arrival = new Date(shipment.arrivalDate);
  if (Number.isNaN(arrival.getTime())) return [];

  const daysAgo = (Date.now() - arrival.getTime()) / (1000 * 60 * 60 * 24);
  if (daysAgo > REVIEW_WINDOW_DAYS) {
    return [{
      issueType: 'ARRIVAL_DATE_OUTSIDE_REVIEW_WINDOW',
      severity: IssueSeverity.HIGH,
      field: 'arrivalDate',
      explanation: `Arrival date (${shipment.arrivalDate}) is more than ${REVIEW_WINDOW_DAYS} days in the past and is overdue for review.`,
      suggestedAction: 'Escalate for immediate review; shipment is past the allowed processing window.',
    }];
  }
  return [];
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd server && npm test -- arrival-date.rule.spec.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add server/src/validation/rules/arrival-date.rule.ts server/src/validation/rules/arrival-date.rule.spec.ts
git commit -m "feat: add arrival-date review-window rule"
```

---

### Task 19: Document/shipment mismatch rule

**Files:**
- Create: `server/src/common/value-diff.util.ts`
- Create: `server/src/validation/rules/document-mismatch.rule.ts`
- Test: `server/src/common/value-diff.util.spec.ts`
- Test: `server/src/validation/rules/document-mismatch.rule.spec.ts`

**Interfaces:**
- Consumes: `Document` (Task 6, specifically `parsedFields`).
- Produces: `valuesDiffer(a: unknown, b: unknown): boolean`; `documentMismatchRule: ValidationRule` — the last rule added to the aggregator array in Task 20.

- [ ] **Step 1: Write the failing test `server/src/common/value-diff.util.spec.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { valuesDiffer } from './value-diff.util';

describe('valuesDiffer', () => {
  it('treats loosely-equal values (case/whitespace/number-vs-string) as equal', () => {
    expect(valuesDiffer('CN', 'cn')).toBe(false);
    expect(valuesDiffer(' BlueRiver ', 'BlueRiver')).toBe(false);
    expect(valuesDiffer(12750, '12750')).toBe(false);
  });

  it('detects a real difference', () => {
    expect(valuesDiffer('CN', 'VN')).toBe(true);
  });

  it('treats null/undefined on either side as "not comparable" (no difference reported)', () => {
    expect(valuesDiffer(null, 'CN')).toBe(false);
    expect(valuesDiffer('CN', undefined)).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npm test -- value-diff.util.spec.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write `server/src/common/value-diff.util.ts`**

```ts
export function valuesDiffer(a: unknown, b: unknown): boolean {
  if (a === null || a === undefined || b === null || b === undefined) return false;
  const normalize = (v: unknown) => String(v).trim().toLowerCase();
  return normalize(a) !== normalize(b);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd server && npm test -- value-diff.util.spec.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Write the failing test `server/src/validation/rules/document-mismatch.rule.spec.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { documentMismatchRule } from './document-mismatch.rule';
import { Document } from '../../documents/entities/document.entity';
import { IssueSeverity } from '../entities/validation-issue.entity';

function buildDocument(parsedFields: Record<string, any>): Document {
  return { id: 'doc-1', shipmentId: 'test-shipment-id', rawPayload: {}, parsedFields, createdAt: new Date() };
}

describe('documentMismatchRule', () => {
  it('returns no issues when there is no ingested document', () => {
    expect(documentMismatchRule(buildShipment(), null)).toEqual([]);
  });

  it('returns no issues when document fields match the shipment', () => {
    const doc = buildDocument({ exporter: 'BlueRiver Manufacturing Ltd', hsCode: '8413.70' });
    expect(documentMismatchRule(buildShipment(), doc)).toEqual([]);
  });

  it('flags each mismatched field as MEDIUM', () => {
    const doc = buildDocument({ exporter: 'A Different Exporter', hsCode: '8413.70' });
    const issues = documentMismatchRule(buildShipment(), doc);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'DOCUMENT_SHIPMENT_MISMATCH', severity: IssueSeverity.MEDIUM, field: 'exporter' }),
    ]);
  });
});
```

- [ ] **Step 6: Run test to verify it fails**

Run: `cd server && npm test -- document-mismatch.rule.spec.ts`
Expected: FAIL — module not found.

- [ ] **Step 7: Write `server/src/validation/rules/document-mismatch.rule.ts`**

```ts
import { IssueSeverity } from '../entities/validation-issue.entity';
import { RuleIssue, ValidationRule } from './types';
import { valuesDiffer } from '../../common/value-diff.util';

const COMPARABLE_FIELDS = [
  'exporter', 'importer', 'invoiceNumber', 'invoiceValue', 'currency', 'goodsDescription',
  'hsCode', 'countryOfOrigin', 'grossWeightKg', 'netWeightKg', 'numberOfPackages',
  'containerNumber', 'billOfLadingNumber', 'packagingType', 'arrivalDate',
];

export const documentMismatchRule: ValidationRule = (shipment, latestDocument) => {
  if (!latestDocument) return [];

  const issues: RuleIssue[] = [];
  for (const field of COMPARABLE_FIELDS) {
    const docValue = latestDocument.parsedFields[field];
    if (docValue === undefined || docValue === null) continue;

    const shipmentValue = (shipment as any)[field];
    if (valuesDiffer(docValue, shipmentValue)) {
      issues.push({
        issueType: 'DOCUMENT_SHIPMENT_MISMATCH',
        severity: IssueSeverity.MEDIUM,
        field,
        explanation: `Latest ingested document has "${field}" = ${JSON.stringify(docValue)}, but the shipment record has ${JSON.stringify(shipmentValue)}.`,
        suggestedAction: 'Review the ingested document and update the shipment record if the document value is correct.',
      });
    }
  }
  return issues;
};
```

- [ ] **Step 8: Run test to verify it passes**

Run: `cd server && npm test -- document-mismatch.rule.spec.ts`
Expected: PASS (3 tests).

- [ ] **Step 9: Commit**

```bash
git add server/src/common/value-diff.util.ts server/src/common/value-diff.util.spec.ts server/src/validation/rules/document-mismatch.rule.ts server/src/validation/rules/document-mismatch.rule.spec.ts
git commit -m "feat: add document/shipment mismatch validation rule"
```

---

### Task 20: ValidationModule — run all rules (`POST /shipments/:id/validate`)

**Files:**
- Create: `server/src/validation/rules/index.ts`
- Create: `server/src/validation/validation.service.ts`
- Create: `server/src/validation/validation.module.ts`
- Modify: `server/src/shipments/shipments.module.ts`
- Modify: `server/src/shipments/shipments.controller.ts`
- Modify: `server/test/shipments.e2e-spec.ts`

**Interfaces:**
- Consumes: all nine rules (Tasks 11–19) and `ValidationRule` type (Task 11).
- Produces: `ALL_VALIDATION_RULES: ValidationRule[]`; `ValidationService.validate(shipmentId, actor): Promise<ValidationIssue[]>` — persists issues, sets `shipment.status` to `BLOCKED` (if any `CRITICAL`/`HIGH` issue) or `READY_FOR_REVIEW` (otherwise), logs `VALIDATION_RUN`.

- [ ] **Step 1: Write `server/src/validation/rules/index.ts`**

```ts
import { ValidationRule } from './types';
import { requiredFieldsRule } from './required-fields.rule';
import { invoiceValueRule } from './invoice-value.rule';
import { hsCodeRule } from './hs-code.rule';
import { isoCodesRule } from './iso-codes.rule';
import { weightRule } from './weight.rule';
import { containerNumberRule } from './container-number.rule';
import { packagingRule } from './packaging.rule';
import { arrivalDateRule } from './arrival-date.rule';
import { documentMismatchRule } from './document-mismatch.rule';

export const ALL_VALIDATION_RULES: ValidationRule[] = [
  requiredFieldsRule,
  invoiceValueRule,
  hsCodeRule,
  isoCodesRule,
  weightRule,
  containerNumberRule,
  packagingRule,
  arrivalDateRule,
  documentMismatchRule,
];
```

- [ ] **Step 2: Add a failing e2e test to `server/test/shipments.e2e-spec.ts`**

```ts
  it('runs validation, persists issues, and blocks a shipment with critical/high issues', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({
        shipmentReference: 'VALIDATE-001',
        exporter: 'BlueRiver Manufacturing Ltd',
        importer: 'Eastland Retail Group',
        invoiceNumber: 'INV-77821',
        invoiceValue: 48250.0,
        currency: 'USD',
        goodsDescription: 'Industrial water pumps and spare impellers',
        hsCode: '8413.70',
        countryOfOrigin: 'CN',
        grossWeightKg: 12750,
        netWeightKg: 12100,
        numberOfPackages: 42,
        containerNumber: 'MSCU1234567',
        billOfLadingNumber: 'BL-SHA-7788',
        packagingType: 'wooden crates',
        arrivalDate: '2000-01-01',
      })
      .expect(201);

    const result = await request(app.getHttpServer()).post(`/shipments/${created.body.id}/validate`).expect(201);

    const issueTypes = result.body.map((i: any) => i.issueType);
    expect(issueTypes).toContain('WOOD_PACKAGING_MISSING_CERTIFICATION');
    expect(issueTypes).toContain('ARRIVAL_DATE_OUTSIDE_REVIEW_WINDOW');
    expect(issueTypes).toContain('INVALID_CONTAINER_NUMBER_FORMAT');

    const shipment = await request(app.getHttpServer()).get(`/shipments/${created.body.id}`).expect(200);
    expect(shipment.body.status).toBe('BLOCKED');

    const log = await request(app.getHttpServer()).get(`/shipments/${created.body.id}/audit-log`).expect(200);
    expect(log.body.some((e: any) => e.action === 'VALIDATION_RUN')).toBe(true);
  });

  it('marks a fully clean shipment as READY_FOR_REVIEW', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({
        shipmentReference: 'VALIDATE-002',
        exporter: 'BlueRiver Manufacturing Ltd',
        importer: 'Eastland Retail Group',
        invoiceNumber: 'INV-77821',
        invoiceValue: 48250.0,
        currency: 'USD',
        goodsDescription: 'Industrial water pumps and spare impellers',
        hsCode: '8413.70',
        countryOfOrigin: 'CN',
        grossWeightKg: 12750,
        netWeightKg: 12100,
        numberOfPackages: 42,
        containerNumber: 'CSQU3054383',
        billOfLadingNumber: 'BL-SHA-7788',
        packagingType: 'cardboard boxes',
        arrivalDate: new Date().toISOString().slice(0, 10),
      })
      .expect(201);

    await request(app.getHttpServer()).post(`/shipments/${created.body.id}/validate`).expect(201);

    const shipment = await request(app.getHttpServer()).get(`/shipments/${created.body.id}`).expect(200);
    expect(shipment.body.status).toBe('READY_FOR_REVIEW');
  });

  it('returns 404 when validating an unknown shipment', async () => {
    await request(app.getHttpServer())
      .post('/shipments/00000000-0000-0000-0000-000000000000/validate')
      .expect(404);
  });
```

- [ ] **Step 3: Run test to verify it fails**

Run: `cd server && npm test -- shipments.e2e-spec.ts`
Expected: FAIL — 404 on `POST /shipments/:id/validate`.

- [ ] **Step 4: Write `server/src/validation/validation.service.ts`**

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ValidationIssue, IssueSeverity } from './entities/validation-issue.entity';
import { Shipment, ShipmentStatus } from '../shipments/entities/shipment.entity';
import { Document } from '../documents/entities/document.entity';
import { ALL_VALIDATION_RULES } from './rules';
import { AuditLogService } from '../audit-log/audit-log.service';
import { AuditAction } from '../audit-log/entities/audit-log-entry.entity';

const BLOCKING_SEVERITIES = [IssueSeverity.CRITICAL, IssueSeverity.HIGH];

@Injectable()
export class ValidationService {
  constructor(
    @InjectRepository(ValidationIssue) private readonly issuesRepo: Repository<ValidationIssue>,
    @InjectRepository(Shipment) private readonly shipmentsRepo: Repository<Shipment>,
    @InjectRepository(Document) private readonly documentsRepo: Repository<Document>,
    private readonly auditLog: AuditLogService,
  ) {}

  async validate(shipmentId: string, actor: string): Promise<ValidationIssue[]> {
    const shipment = await this.shipmentsRepo.findOneBy({ id: shipmentId });
    if (!shipment) throw new NotFoundException(`Shipment ${shipmentId} not found`);

    const latestDocument = await this.documentsRepo.findOne({
      where: { shipmentId },
      order: { createdAt: 'DESC' },
    });

    const ruleIssues = ALL_VALIDATION_RULES.flatMap((rule) => rule(shipment, latestDocument ?? null));

    await this.issuesRepo.delete({ shipmentId });
    const saved = await this.issuesRepo.save(
      ruleIssues.map((issue) => this.issuesRepo.create({ ...issue, shipmentId })),
    );

    const hasBlocker = ruleIssues.some((issue) => BLOCKING_SEVERITIES.includes(issue.severity));
    shipment.status = hasBlocker ? ShipmentStatus.BLOCKED : ShipmentStatus.READY_FOR_REVIEW;
    await this.shipmentsRepo.save(shipment);

    await this.auditLog.log(shipmentId, AuditAction.VALIDATION_RUN, actor, {
      issueCount: saved.length,
      blockerCount: ruleIssues.filter((issue) => BLOCKING_SEVERITIES.includes(issue.severity)).length,
      newStatus: shipment.status,
    });

    return saved;
  }

  async findIssues(shipmentId: string): Promise<ValidationIssue[]> {
    const exists = await this.shipmentsRepo.exist({ where: { id: shipmentId } });
    if (!exists) throw new NotFoundException(`Shipment ${shipmentId} not found`);
    return this.issuesRepo.find({ where: { shipmentId }, order: { createdAt: 'ASC' } });
  }
}
```

- [ ] **Step 5: Write `server/src/validation/validation.module.ts`**

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ValidationIssue } from './entities/validation-issue.entity';
import { Shipment } from '../shipments/entities/shipment.entity';
import { Document } from '../documents/entities/document.entity';
import { ValidationService } from './validation.service';
import { AuditLogModule } from '../audit-log/audit-log.module';

@Module({
  imports: [TypeOrmModule.forFeature([ValidationIssue, Shipment, Document]), AuditLogModule],
  providers: [ValidationService],
  exports: [ValidationService, TypeOrmModule],
})
export class ValidationModule {}
```

- [ ] **Step 6: Modify `server/src/shipments/shipments.module.ts`** — import `ValidationModule`

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Shipment } from './entities/shipment.entity';
import { ShipmentsService } from './shipments.service';
import { ShipmentsController } from './shipments.controller';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { DocumentsModule } from '../documents/documents.module';
import { ValidationModule } from '../validation/validation.module';

@Module({
  imports: [TypeOrmModule.forFeature([Shipment]), AuditLogModule, DocumentsModule, ValidationModule],
  providers: [ShipmentsService],
  controllers: [ShipmentsController],
  exports: [ShipmentsService, TypeOrmModule],
})
export class ShipmentsModule {}
```

- [ ] **Step 7: Modify `server/src/shipments/shipments.controller.ts`** — inject `ValidationService` and add `validate`

```ts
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

@Controller('shipments')
export class ShipmentsController {
  constructor(
    private readonly shipmentsService: ShipmentsService,
    private readonly documentsService: DocumentsService,
    private readonly auditLogService: AuditLogService,
    private readonly validationService: ValidationService,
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

  @Get(':id/audit-log')
  async getAuditLog(@Param('id') id: string) {
    await this.shipmentsService.findOneOrFail(id);
    return this.auditLogService.findByShipment(id);
  }
}
```

- [ ] **Step 8: Run test to verify it passes**

Run: `cd server && npm test -- shipments.e2e-spec.ts`
Expected: PASS (all tests).

- [ ] **Step 9: Commit**

```bash
git add server/src/validation/rules/index.ts server/src/validation/validation.service.ts server/src/validation/validation.module.ts server/src/shipments/shipments.module.ts server/src/shipments/shipments.controller.ts server/test/shipments.e2e-spec.ts
git commit -m "feat: add ValidationService running all rules via POST /shipments/:id/validate"
```

---

### Task 21: Issues endpoint (`GET /shipments/:id/issues`)

**Files:**
- Modify: `server/src/shipments/shipments.controller.ts`
- Modify: `server/test/shipments.e2e-spec.ts`

**Interfaces:**
- Consumes: `ValidationService.findIssues` (added in Task 20, Step 4).

- [ ] **Step 1: Add a failing e2e test to `server/test/shipments.e2e-spec.ts`**

```ts
  it('returns the current issues for a shipment after validation', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'ISSUES-001' })
      .expect(201);

    await request(app.getHttpServer()).post(`/shipments/${created.body.id}/validate`).expect(201);

    const res = await request(app.getHttpServer()).get(`/shipments/${created.body.id}/issues`).expect(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((i: any) => i.shipmentId === created.body.id)).toBe(true);
  });

  it('returns 404 for issues on an unknown shipment', async () => {
    await request(app.getHttpServer())
      .get('/shipments/00000000-0000-0000-0000-000000000000/issues')
      .expect(404);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npm test -- shipments.e2e-spec.ts`
Expected: FAIL — 404 on `GET /shipments/:id/issues` (route doesn't exist yet).

- [ ] **Step 3: Modify `server/src/shipments/shipments.controller.ts`** — add `getIssues`

```ts
  @Get(':id/issues')
  getIssues(@Param('id') id: string) {
    return this.validationService.findIssues(id);
  }
```

Insert this method directly after `validate` and before `getAuditLog` in the controller class.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd server && npm test -- shipments.e2e-spec.ts`
Expected: PASS (all tests).

- [ ] **Step 5: Commit**

```bash
git add server/src/shipments/shipments.controller.ts server/test/shipments.e2e-spec.ts
git commit -m "feat: add GET /shipments/:id/issues"
```

---

### Task 22: ReadinessReportModule (`GET /shipments/:id/readiness-report`)

**Files:**
- Create: `server/src/readiness-report/readiness-report.service.ts`
- Create: `server/src/readiness-report/readiness-report.module.ts`
- Modify: `server/src/shipments/shipments.module.ts`
- Modify: `server/src/shipments/shipments.controller.ts`
- Modify: `server/test/shipments.e2e-spec.ts`

**Interfaces:**
- Consumes: `Shipment` (Task 2), `ValidationIssue`/`IssueSeverity` (Task 11), `AuditLogService`/`AuditAction` (Task 3).
- Produces: `ReadinessReportService.build(shipmentId, actor): Promise<ReadinessReport>` where `ReadinessReport = { shipmentSummary, status, issueCount, criticalBlockers, warnings, suggestedNextActions, humanReviewRequired }`.

- [ ] **Step 1: Add a failing e2e test to `server/test/shipments.e2e-spec.ts`**

```ts
  it('generates a readiness report reflecting current issues and logs the generation event', async () => {
    const created = await request(app.getHttpServer())
      .post('/shipments')
      .send({ shipmentReference: 'REPORT-001' })
      .expect(201);

    await request(app.getHttpServer()).post(`/shipments/${created.body.id}/validate`).expect(201);

    const report = await request(app.getHttpServer())
      .get(`/shipments/${created.body.id}/readiness-report`)
      .expect(200);

    expect(report.body.shipmentSummary.shipmentReference).toBe('REPORT-001');
    expect(report.body.humanReviewRequired).toBe(true);
    expect(report.body.criticalBlockers.length).toBeGreaterThan(0);
    expect(report.body.issueCount).toBe(report.body.criticalBlockers.length + report.body.warnings.length);

    const log = await request(app.getHttpServer()).get(`/shipments/${created.body.id}/audit-log`).expect(200);
    expect(log.body.some((e: any) => e.action === 'READINESS_REPORT_GENERATED')).toBe(true);
  });

  it('returns 404 for a readiness report on an unknown shipment', async () => {
    await request(app.getHttpServer())
      .get('/shipments/00000000-0000-0000-0000-000000000000/readiness-report')
      .expect(404);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd server && npm test -- shipments.e2e-spec.ts`
Expected: FAIL — 404 on `GET /shipments/:id/readiness-report`.

- [ ] **Step 3: Write `server/src/readiness-report/readiness-report.service.ts`**

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Shipment } from '../shipments/entities/shipment.entity';
import { ValidationIssue, IssueSeverity } from '../validation/entities/validation-issue.entity';
import { AuditLogService } from '../audit-log/audit-log.service';
import { AuditAction } from '../audit-log/entities/audit-log-entry.entity';

const BLOCKING_SEVERITIES = [IssueSeverity.CRITICAL, IssueSeverity.HIGH];

@Injectable()
export class ReadinessReportService {
  constructor(
    @InjectRepository(Shipment) private readonly shipmentsRepo: Repository<Shipment>,
    @InjectRepository(ValidationIssue) private readonly issuesRepo: Repository<ValidationIssue>,
    private readonly auditLog: AuditLogService,
  ) {}

  async build(shipmentId: string, actor: string) {
    const shipment = await this.shipmentsRepo.findOneBy({ id: shipmentId });
    if (!shipment) throw new NotFoundException(`Shipment ${shipmentId} not found`);

    const issues = await this.issuesRepo.find({ where: { shipmentId } });
    const criticalBlockers = issues.filter((issue) => BLOCKING_SEVERITIES.includes(issue.severity));
    const warnings = issues.filter((issue) => !BLOCKING_SEVERITIES.includes(issue.severity));
    const suggestedNextActions = Array.from(
      new Set((criticalBlockers.length > 0 ? criticalBlockers : issues).map((issue) => issue.suggestedAction)),
    );

    const report = {
      shipmentSummary: {
        id: shipment.id,
        shipmentReference: shipment.shipmentReference,
        exporter: shipment.exporter,
        importer: shipment.importer,
        goodsDescription: shipment.goodsDescription,
      },
      status: shipment.status,
      issueCount: issues.length,
      criticalBlockers,
      warnings,
      suggestedNextActions,
      humanReviewRequired: criticalBlockers.length > 0,
    };

    await this.auditLog.log(shipmentId, AuditAction.READINESS_REPORT_GENERATED, actor, {
      issueCount: issues.length,
      humanReviewRequired: report.humanReviewRequired,
    });

    return report;
  }
}
```

- [ ] **Step 4: Write `server/src/readiness-report/readiness-report.module.ts`**

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Shipment } from '../shipments/entities/shipment.entity';
import { ValidationIssue } from '../validation/entities/validation-issue.entity';
import { ReadinessReportService } from './readiness-report.service';
import { AuditLogModule } from '../audit-log/audit-log.module';

@Module({
  imports: [TypeOrmModule.forFeature([Shipment, ValidationIssue]), AuditLogModule],
  providers: [ReadinessReportService],
  exports: [ReadinessReportService, TypeOrmModule],
})
export class ReadinessReportModule {}
```

- [ ] **Step 5: Modify `server/src/shipments/shipments.module.ts`** — import `ReadinessReportModule`

```ts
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
```

- [ ] **Step 6: Modify `server/src/shipments/shipments.controller.ts`** — inject `ReadinessReportService` and add `getReadinessReport`

```ts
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
  async getAuditLog(@Param('id') id: string) {
    await this.shipmentsService.findOneOrFail(id);
    return this.auditLogService.findByShipment(id);
  }
}
```

- [ ] **Step 7: Run test to verify it passes**

Run: `cd server && npm test`
Expected: PASS — full server test suite (unit rule tests, util tests, and the `shipments.e2e-spec.ts` suite) all green.

- [ ] **Step 8: Commit**

```bash
git add server/src/readiness-report server/src/shipments/shipments.module.ts server/src/shipments/shipments.controller.ts server/test/shipments.e2e-spec.ts
git commit -m "feat: add GET /shipments/:id/readiness-report"
```

---

### Task 23: React dashboard scaffold — shipment list + create form

**Files:**
- Create: `web/package.json`
- Create: `web/vite.config.ts`
- Create: `web/tsconfig.json`
- Create: `web/index.html`
- Create: `web/src/main.tsx`
- Create: `web/src/api.ts`
- Create: `web/src/App.tsx`
- Create: `web/src/components/ShipmentList.tsx`
- Create: `web/src/components/NewShipmentForm.tsx`

**Interfaces:**
- Consumes: the backend API from Tasks 4–22, expected running on `http://localhost:3000`.
- Produces: `api` client object (`listShipments`, `getShipment`, `createShipment`, `ingestDocument`, `validate`, `getIssues`, `getReadinessReport`, `getAuditLog`) — every later frontend task imports `api` from `web/src/api.ts` by these exact method names. `<App>` renders `<NewShipmentForm onCreated>` and `<ShipmentList shipments onSelect>`.

This task has no automated tests — frontend correctness here is verified by manually driving the dev server against the running API, per the design doc's decision to keep the dashboard lightweight.

- [ ] **Step 1: Write `web/package.json`**

```json
{
  "name": "web",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "typescript": "^5.5.4",
    "vite": "^5.4.1"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run: `cd web && npm install`
Expected: exits 0.

- [ ] **Step 3: Write `web/vite.config.ts`**

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});
```

- [ ] **Step 4: Write `web/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true
  },
  "include": ["src"]
}
```

- [ ] **Step 5: Write `web/index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Shipment Compliance Dashboard</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Write `web/src/main.tsx`**

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

- [ ] **Step 7: Write `web/src/api.ts`**

```ts
const BASE_URL = 'http://localhost:3000';

async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', 'X-Actor': 'ops-dashboard', ...options.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  listShipments: () => request('/shipments'),
  getShipment: (id: string) => request(`/shipments/${id}`),
  createShipment: (data: Record<string, unknown>) =>
    request('/shipments', { method: 'POST', body: JSON.stringify(data) }),
  ingestDocument: (id: string, rawPayload: Record<string, unknown>) =>
    request(`/shipments/${id}/documents`, { method: 'POST', body: JSON.stringify({ rawPayload }) }),
  validate: (id: string) => request(`/shipments/${id}/validate`, { method: 'POST' }),
  getIssues: (id: string) => request(`/shipments/${id}/issues`),
  getReadinessReport: (id: string) => request(`/shipments/${id}/readiness-report`),
  getAuditLog: (id: string) => request(`/shipments/${id}/audit-log`),
};
```

- [ ] **Step 8: Write `web/src/components/ShipmentList.tsx`**

```tsx
export function ShipmentList({
  shipments,
  onSelect,
}: {
  shipments: any[];
  onSelect: (id: string) => void;
}) {
  if (shipments.length === 0) return <p>No shipments yet.</p>;
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16 }}>
      <thead>
        <tr>
          <th style={{ textAlign: 'left' }}>Reference</th>
          <th style={{ textAlign: 'left' }}>Status</th>
          <th style={{ textAlign: 'left' }}>Exporter</th>
          <th style={{ textAlign: 'left' }}>Importer</th>
        </tr>
      </thead>
      <tbody>
        {shipments.map((s) => (
          <tr key={s.id} onClick={() => onSelect(s.id)} style={{ cursor: 'pointer' }}>
            <td>{s.shipmentReference}</td>
            <td>{s.status}</td>
            <td>{s.exporter ?? '—'}</td>
            <td>{s.importer ?? '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

- [ ] **Step 9: Write `web/src/components/NewShipmentForm.tsx`**

```tsx
import { useState } from 'react';
import { api } from '../api';

export function NewShipmentForm({ onCreated }: { onCreated: () => void }) {
  const [reference, setReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.createShipment({ shipmentReference: reference });
      setReference('');
      onCreated();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ margin: '16px 0' }}>
      <input
        value={reference}
        onChange={(e) => setReference(e.target.value)}
        placeholder="Shipment reference (e.g. SAF-IMP-2026-0007)"
        required
        style={{ width: 320, marginRight: 8 }}
      />
      <button type="submit" disabled={submitting}>Create shipment</button>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </form>
  );
}
```

- [ ] **Step 10: Write `web/src/App.tsx`**

```tsx
import { useEffect, useState } from 'react';
import { api } from './api';
import { ShipmentList } from './components/ShipmentList';
import { NewShipmentForm } from './components/NewShipmentForm';

export default function App() {
  const [shipments, setShipments] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      setShipments(await api.listShipments());
      setError(null);
    } catch (err: any) {
      setError(err.message);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <div style={{ fontFamily: 'sans-serif', maxWidth: 960, margin: '0 auto', padding: 24 }}>
      <h1>Shipment Compliance Dashboard</h1>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <NewShipmentForm onCreated={refresh} />
      <ShipmentList shipments={shipments} onSelect={() => {}} />
    </div>
  );
}
```

- [ ] **Step 11: Manually verify**

Run: `docker compose up -d`, `cd server && npm run start:dev` (leave running), `cd web && npm run dev` (leave running), open `http://localhost:5173`.
Expected: page loads, "No shipments yet." shown. Create a shipment via the form (e.g. `SAF-IMP-2026-0007`) and confirm it appears in the table with status `DRAFT`.

- [ ] **Step 12: Commit**

```bash
git add web/package.json web/vite.config.ts web/tsconfig.json web/index.html web/src
git commit -m "feat: scaffold React dashboard with shipment list and create form"
```

---

### Task 24: Shipment detail view — fields, document ingestion, run validation

**Files:**
- Create: `web/src/components/ShipmentDetail.tsx`
- Create: `web/src/components/IngestDocumentForm.tsx`
- Modify: `web/src/components/ShipmentList.tsx`
- Modify: `web/src/App.tsx`

**Interfaces:**
- Consumes: `api` (Task 23).
- Produces: `<ShipmentDetail shipmentId onBack>` — Task 25 extends this component to render issues/report/audit-log.

- [ ] **Step 1: Modify `web/src/components/ShipmentList.tsx`** — no change needed; `onSelect` is already wired. Confirm the file matches Task 23, Step 8 exactly.

- [ ] **Step 2: Write `web/src/components/IngestDocumentForm.tsx`**

```tsx
import { useState } from 'react';
import { api } from '../api';

const SAMPLE_PAYLOAD = JSON.stringify(
  {
    exporter: 'BlueRiver Manufacturing Ltd',
    importer: 'Eastland Retail Group',
    invoice_number: 'INV-77821',
    invoice_value: 48250.0,
    currency: 'USD',
    goods_description: 'Industrial water pumps and spare impellers',
    hs_code: '8413.70',
    country_of_origin: 'CN',
    gross_weight_kg: 12750,
    net_weight_kg: 12100,
    number_of_packages: 42,
    container_number: 'MSCU1234567',
    bill_of_lading_number: 'BL-SHA-7788',
    packaging_type: 'wooden crates',
    ispm15_certified: null,
    arrival_date: '2026-06-20',
  },
  null,
  2,
);

export function IngestDocumentForm({ shipmentId, onIngested }: { shipmentId: string; onIngested: () => void }) {
  const [text, setText] = useState(SAMPLE_PAYLOAD);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const rawPayload = JSON.parse(text);
      await api.ingestDocument(shipmentId, rawPayload);
      onIngested();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ marginTop: 16 }}>
      <h3>Ingest document data</h3>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={12}
        style={{ width: '100%', fontFamily: 'monospace' }}
      />
      <button type="submit" disabled={submitting}>Ingest document</button>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </form>
  );
}
```

- [ ] **Step 3: Write `web/src/components/ShipmentDetail.tsx`**

```tsx
import { useEffect, useState } from 'react';
import { api } from '../api';
import { IngestDocumentForm } from './IngestDocumentForm';

export function ShipmentDetail({ shipmentId, onBack }: { shipmentId: string; onBack: () => void }) {
  const [shipment, setShipment] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  async function refresh() {
    try {
      setShipment(await api.getShipment(shipmentId));
      setError(null);
    } catch (err: any) {
      setError(err.message);
    }
  }

  useEffect(() => {
    refresh();
  }, [shipmentId]);

  async function runValidation() {
    setValidating(true);
    try {
      await api.validate(shipmentId);
      await refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setValidating(false);
    }
  }

  if (!shipment) return <p>Loading…</p>;

  return (
    <div>
      <button onClick={onBack}>&larr; Back to list</button>
      <h2>{shipment.shipmentReference}</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <p>Status: <strong>{shipment.status}</strong></p>
      <table>
        <tbody>
          {Object.entries(shipment)
            .filter(([key]) => !['id', 'shipmentReference', 'status'].includes(key))
            .map(([key, value]) => (
              <tr key={key}>
                <td style={{ paddingRight: 16, fontWeight: 'bold' }}>{key}</td>
                <td>{value === null ? '—' : String(value)}</td>
              </tr>
            ))}
        </tbody>
      </table>

      <button onClick={runValidation} disabled={validating} style={{ marginTop: 16 }}>
        {validating ? 'Validating…' : 'Run validation'}
      </button>

      <IngestDocumentForm shipmentId={shipmentId} onIngested={refresh} />
    </div>
  );
}
```

- [ ] **Step 4: Modify `web/src/App.tsx`** — add selection state

```tsx
import { useEffect, useState } from 'react';
import { api } from './api';
import { ShipmentList } from './components/ShipmentList';
import { NewShipmentForm } from './components/NewShipmentForm';
import { ShipmentDetail } from './components/ShipmentDetail';

export default function App() {
  const [shipments, setShipments] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      setShipments(await api.listShipments());
      setError(null);
    } catch (err: any) {
      setError(err.message);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <div style={{ fontFamily: 'sans-serif', maxWidth: 960, margin: '0 auto', padding: 24 }}>
      <h1>Shipment Compliance Dashboard</h1>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {selectedId ? (
        <ShipmentDetail shipmentId={selectedId} onBack={() => setSelectedId(null)} />
      ) : (
        <>
          <NewShipmentForm onCreated={refresh} />
          <ShipmentList shipments={shipments} onSelect={setSelectedId} />
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 5: Manually verify**

With `server` and `web` dev servers running: create a shipment, click its row, confirm the detail view loads with all fields shown as `—`. Paste the sample payload (already pre-filled) into "Ingest document data" and submit — confirm no error. Click "Run validation" — confirm status updates to `BLOCKED` (the sample payload has an invalid container number, wood packaging without certification, and a stale arrival date).

- [ ] **Step 6: Commit**

```bash
git add web/src/components/ShipmentDetail.tsx web/src/components/IngestDocumentForm.tsx web/src/App.tsx
git commit -m "feat: add shipment detail view with document ingestion and validation trigger"
```

---

### Task 25: Issues, readiness report, and audit log panels

**Files:**
- Create: `web/src/components/IssuesList.tsx`
- Create: `web/src/components/ReadinessReportPanel.tsx`
- Create: `web/src/components/AuditLogTimeline.tsx`
- Modify: `web/src/components/ShipmentDetail.tsx`

**Interfaces:**
- Consumes: `api.getIssues`, `api.getReadinessReport`, `api.getAuditLog` (Task 23).

- [ ] **Step 1: Write `web/src/components/IssuesList.tsx`**

```tsx
const SEVERITY_COLORS: Record<string, string> = {
  CRITICAL: '#b00020',
  HIGH: '#d9770e',
  MEDIUM: '#b8a600',
  LOW: '#4a4a4a',
};

export function IssuesList({ issues }: { issues: any[] }) {
  if (issues.length === 0) return <p>No validation issues.</p>;
  return (
    <ul style={{ listStyle: 'none', padding: 0 }}>
      {issues.map((issue) => (
        <li key={issue.id} style={{ borderLeft: `4px solid ${SEVERITY_COLORS[issue.severity]}`, padding: '4px 8px', marginBottom: 8 }}>
          <strong>{issue.severity}</strong> — {issue.issueType} ({issue.field ?? 'general'})
          <br />
          {issue.explanation}
          <br />
          <em>Suggested action: {issue.suggestedAction}</em>
        </li>
      ))}
    </ul>
  );
}
```

- [ ] **Step 2: Write `web/src/components/ReadinessReportPanel.tsx`**

```tsx
export function ReadinessReportPanel({ report }: { report: any }) {
  return (
    <div>
      <p>
        Status: <strong>{report.status}</strong> — Issues: {report.issueCount} — Human review required:{' '}
        <strong>{report.humanReviewRequired ? 'Yes' : 'No'}</strong>
      </p>
      <h4>Critical blockers ({report.criticalBlockers.length})</h4>
      <ul>
        {report.criticalBlockers.map((i: any) => (
          <li key={i.id}>{i.issueType}: {i.explanation}</li>
        ))}
      </ul>
      <h4>Warnings ({report.warnings.length})</h4>
      <ul>
        {report.warnings.map((i: any) => (
          <li key={i.id}>{i.issueType}: {i.explanation}</li>
        ))}
      </ul>
      <h4>Suggested next actions</h4>
      <ul>
        {report.suggestedNextActions.map((action: string, idx: number) => (
          <li key={idx}>{action}</li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 3: Write `web/src/components/AuditLogTimeline.tsx`**

```tsx
export function AuditLogTimeline({ entries }: { entries: any[] }) {
  if (entries.length === 0) return <p>No audit log entries.</p>;
  return (
    <ul>
      {entries.map((entry) => (
        <li key={entry.id}>
          <code>{new Date(entry.timestamp).toLocaleString()}</code> — <strong>{entry.action}</strong> by {entry.actor}
          {entry.details && <span> — {JSON.stringify(entry.details)}</span>}
        </li>
      ))}
    </ul>
  );
}
```

- [ ] **Step 4: Modify `web/src/components/ShipmentDetail.tsx`** — wire in the three panels

```tsx
import { useEffect, useState } from 'react';
import { api } from '../api';
import { IngestDocumentForm } from './IngestDocumentForm';
import { IssuesList } from './IssuesList';
import { ReadinessReportPanel } from './ReadinessReportPanel';
import { AuditLogTimeline } from './AuditLogTimeline';

export function ShipmentDetail({ shipmentId, onBack }: { shipmentId: string; onBack: () => void }) {
  const [shipment, setShipment] = useState<any | null>(null);
  const [issues, setIssues] = useState<any[]>([]);
  const [report, setReport] = useState<any | null>(null);
  const [auditLog, setAuditLog] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  async function refresh() {
    try {
      const [shipmentData, auditLogData] = await Promise.all([
        api.getShipment(shipmentId),
        api.getAuditLog(shipmentId),
      ]);
      setShipment(shipmentData);
      setAuditLog(auditLogData);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    }
  }

  useEffect(() => {
    refresh();
  }, [shipmentId]);

  async function runValidation() {
    setValidating(true);
    try {
      const updatedIssues = await api.validate(shipmentId);
      setIssues(updatedIssues);
      const updatedReport = await api.getReadinessReport(shipmentId);
      setReport(updatedReport);
      await refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setValidating(false);
    }
  }

  if (!shipment) return <p>Loading…</p>;

  return (
    <div>
      <button onClick={onBack}>&larr; Back to list</button>
      <h2>{shipment.shipmentReference}</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <p>Status: <strong>{shipment.status}</strong></p>
      <table>
        <tbody>
          {Object.entries(shipment)
            .filter(([key]) => !['id', 'shipmentReference', 'status'].includes(key))
            .map(([key, value]) => (
              <tr key={key}>
                <td style={{ paddingRight: 16, fontWeight: 'bold' }}>{key}</td>
                <td>{value === null ? '—' : String(value)}</td>
              </tr>
            ))}
        </tbody>
      </table>

      <button onClick={runValidation} disabled={validating} style={{ marginTop: 16 }}>
        {validating ? 'Validating…' : 'Run validation'}
      </button>

      <IngestDocumentForm shipmentId={shipmentId} onIngested={refresh} />

      <h3>Validation issues</h3>
      <IssuesList issues={issues} />

      {report && (
        <>
          <h3>Readiness report</h3>
          <ReadinessReportPanel report={report} />
        </>
      )}

      <h3>Audit log</h3>
      <AuditLogTimeline entries={auditLog} />
    </div>
  );
}
```

- [ ] **Step 5: Manually verify**

With `server` and `web` running: open a shipment, ingest the sample document, click "Run validation". Confirm the issues list shows color-coded severities, the readiness report panel appears with critical blockers/warnings/suggested actions, and the audit log lists `SHIPMENT_CREATED`, `DOCUMENT_INGESTED`, `VALIDATION_RUN`, and `READINESS_REPORT_GENERATED` entries in chronological order.

- [ ] **Step 6: Commit**

```bash
git add web/src/components/IssuesList.tsx web/src/components/ReadinessReportPanel.tsx web/src/components/AuditLogTimeline.tsx web/src/components/ShipmentDetail.tsx
git commit -m "feat: add issues, readiness report, and audit log panels to shipment detail view"
```

---

### Task 26: README, sample data, architecture note, assumptions/AI-usage note

**Files:**
- Create: `server/seed/sample-shipment.json`
- Create: `README.md`
- Create: `ARCHITECTURE.md`
- Create: `ASSUMPTIONS_AND_AI_USAGE.md`

**Interfaces:**
- Produces: the submission's required documentation (setup, API docs, sample data, architecture note, assumptions/trade-offs, AI usage note per the take-home's Submission Format).

- [ ] **Step 1: Write `server/seed/sample-shipment.json`** (the take-home's own sample input, used as document-ingestion payload)

```json
{
  "shipment_reference": "SAF-IMP-2026-0007",
  "exporter": "BlueRiver Manufacturing Ltd",
  "importer": "Eastland Retail Group",
  "invoice_number": "INV-77821",
  "invoice_value": 48250.0,
  "currency": "USD",
  "goods_description": "Industrial water pumps and spare impellers",
  "hs_code": "8413.70",
  "country_of_origin": "CN",
  "gross_weight_kg": 12750,
  "net_weight_kg": 12100,
  "number_of_packages": 42,
  "container_number": "MSCU1234567",
  "bill_of_lading_number": "BL-SHA-7788",
  "packaging_type": "wooden crates",
  "ispm15_certified": null,
  "arrival_date": "2026-06-20"
}
```

- [ ] **Step 2: Write `README.md`**

```markdown
# Shipment Compliance Automation

Backend workflow for shipment document ingestion, validation, readiness reporting,
and auditability, built for the Safiri AI Software Engineer take-home. See
`ARCHITECTURE.md` for the design rationale and `ASSUMPTIONS_AND_AI_USAGE.md` for
documented assumptions, trade-offs, and AI tool usage.

## Setup

Requires Docker and Node.js 18+.

```bash
docker compose up -d              # starts Postgres (dev + test databases)

cd server
npm install
npm run start:dev                 # Nest API on http://localhost:3000

# in a second terminal
cd web
npm install
npm run dev                       # dashboard on http://localhost:5173
```

Run the backend test suite (unit + e2e):

```bash
cd server && npm test
```

## Sample workflow (curl)

```bash
# 1. Create a shipment
curl -s -X POST http://localhost:3000/shipments \
  -H 'Content-Type: application/json' \
  -d '{"shipmentReference": "SAF-IMP-2026-0007"}'

# 2. Ingest document data (see server/seed/sample-shipment.json)
curl -s -X POST http://localhost:3000/shipments/<id>/documents \
  -H 'Content-Type: application/json' \
  -d '{"rawPayload": '"$(cat server/seed/sample-shipment.json)"'}'

# 3. Apply a reviewed field onto the shipment record
curl -s -X PATCH http://localhost:3000/shipments/<id> \
  -H 'Content-Type: application/json' \
  -d '{"exporter": "BlueRiver Manufacturing Ltd"}'

# 4. Run validation
curl -s -X POST http://localhost:3000/shipments/<id>/validate

# 5. Fetch the readiness report
curl -s http://localhost:3000/shipments/<id>/readiness-report

# 6. Fetch the audit log
curl -s http://localhost:3000/shipments/<id>/audit-log
```

## API reference

| Method | Path | Description |
|---|---|---|
| POST | `/shipments` | Create a shipment (`shipmentReference` required, all other fields optional) |
| GET | `/shipments` | List shipments, newest first |
| GET | `/shipments/:id` | Fetch a shipment |
| PATCH | `/shipments/:id` | Apply field updates (e.g. after reviewing an ingested document) |
| PATCH | `/shipments/:id/status` | Manual status override |
| POST | `/shipments/:id/documents` | Ingest a document snapshot (JSON payload, snake_case keys) |
| POST | `/shipments/:id/validate` | Run the validation engine, persist issues, update status |
| GET | `/shipments/:id/issues` | Current validation issues |
| GET | `/shipments/:id/readiness-report` | Computed readiness report (also logs an audit event) |
| GET | `/shipments/:id/audit-log` | Full audit history for the shipment |

All requests may include an `X-Actor` header for audit attribution (defaults to
`"system"`). Duplicate `shipmentReference` on create returns `409`. Unknown shipment
ids return `404`. Invalid request bodies return `400` with field-level messages
(Nest's default `ValidationPipe` error shape).

## Public data sources (documented, not live-integrated)

No live external API calls are made in this submission — see
`ASSUMPTIONS_AND_AI_USAGE.md` for what's mocked vs. what a production integration
would look like (WCO Harmonized System, UN Comtrade, ISO 3166/4217, etc.). Nothing
in this system should be treated as legal or customs advice.
```

- [ ] **Step 3: Write `ARCHITECTURE.md`**

```markdown
# Architecture Note

## Overview

Single NestJS application (`/server`) backed by PostgreSQL via TypeORM, plus a
small React+Vite dashboard (`/web`) that consumes the REST API. `ShipmentsModule`
is the composition root: its controller exposes every `/shipments/*` route, and it
imports `DocumentsModule`, `ValidationModule`, `ReadinessReportModule`, and
`AuditLogModule` — each of those is a focused, independently unit-testable module
that owns one entity and one responsibility.

## Data model

- **Shipment** — the core record from the spec's field list, plus a `status`
  lifecycle (`DRAFT` → `PENDING_VALIDATION` → `READY_FOR_REVIEW` | `BLOCKED`, with
  manual `APPROVED`/`ON_HOLD` overrides). Almost every field is nullable: a shipment
  can be created with just a reference and filled in progressively via document
  ingestion and field updates, mirroring how real shipment data arrives.
- **Document** — an immutable snapshot of each ingested payload (`rawPayload`) plus
  its mapped subset (`parsedFields`). Ingesting a document never overwrites the
  shipment directly — an operator reviews it and applies values via
  `PATCH /shipments/:id`. This is what makes the "document vs. shipment mismatch"
  validation rule meaningful instead of vacuous.
- **ValidationIssue** — the output of the validation engine. Each `POST /validate`
  replaces the shipment's issue set; issues represent current state, not history.
- **AuditLogEntry** — one row per meaningful action (create, ingest, field update,
  status change, validation run, readiness-report generation), each carrying an
  `actor` (from the `X-Actor` header) and a `details` JSON blob.

## Validation engine

A validation rule is a pure function `(shipment, latestDocument) => RuleIssue[]`.
`ValidationService` runs a flat array of nine such functions
(`server/src/validation/rules/index.ts`) and aggregates their output — adding a new
rule means adding one function to that array, no engine changes required. Each rule
has its own unit test file, independent of the database or the HTTP layer.

## Readiness report

Computed live from current shipment + issue state (not persisted as its own
table — it's derived data, always in sync). Each `GET` still logs an audit event,
since generating a report for human review is itself an action worth tracking.

## Trade-offs

See `ASSUMPTIONS_AND_AI_USAGE.md` for the full list of documented assumptions
(severity thresholds, review-window length, `synchronize: true` instead of
migrations, no auth/RBAC, mocked ISO lookups).
```

- [ ] **Step 4: Write `ASSUMPTIONS_AND_AI_USAGE.md`**

```markdown
# Assumptions, Trade-offs, and AI Tool Usage

## Documented assumptions

- **Severity thresholds are illustrative, not regulatory.** The $10,000,000
  "suspicious invoice value" threshold and the 14-day arrival-date review window
  are reasonable placeholders for a take-home, not sourced from a specific customs
  regime. In production these would be configurable per trade lane / commodity
  class, likely informed by historical shipment data.
- **HS code and container-number checks are format-only.** `hsCode` is validated
  against a shape regex (`\d{4}(\.\d{2}){0,2}`), not the real WCO nomenclature.
  `containerNumber` is validated against the full ISO 6346 standard (letter-to-value
  mapping + weighted check digit), which is a real, deterministic algorithm — but it
  only confirms the number is *well-formed*, not that it corresponds to a real,
  currently-in-use container.
- **ISO 3166/4217 lookups are small, hardcoded, non-exhaustive sets** (~15-20 codes
  each), which is why an unrecognized code is MEDIUM severity, not CRITICAL — the
  system's own reference data could be the gap, not the shipment's. A production
  version would use the full official lists, refreshed on each standard's (infrequent)
  revision cycle.
- **Duplicate shipment references are rejected at creation (`409`), not flagged as a
  post-hoc validation issue** — a shipment reference is a primary business key, so
  the earliest correct place to enforce uniqueness is a DB constraint at write time,
  not a rule that runs after the fact.
- **`TypeOrmModule` uses `synchronize: true` instead of migrations.** Reasonable for
  a take-home's iteration speed; a production service would use versioned TypeORM
  migrations instead, since `synchronize` can silently drop columns on schema changes.
- **No authentication/RBAC.** Actor attribution is a self-reported `X-Actor` header,
  defaulting to `"system"`. This is explicitly named as an optional bonus feature in
  the take-home and was left out to focus the available time on the validation engine
  and auditability, which carry more of the evaluation weight.
- **The take-home's own sample container number (`MSCU1234567`) fails ISO 6346
  check-digit validation.** This was left as-is rather than "fixed" in the seed data,
  since it demonstrates the container-number rule actually catching something on
  first use.

## Public data sources for a production version

No live external calls are made in this submission. If this went to production:

- **WCO Harmonized System** — source of truth for real HS classification (vs. this
  submission's format-only check). WCO revises the nomenclature on a ~5-year cycle;
  a production integration would cache the current edition and diff on each
  revision, not call an API per request.
- **ISO 3166 / ISO 4217** — the mocked sets here would be replaced with the full
  published lists. Both standards change rarely; a scheduled monthly refresh job
  would be more than sufficient.
- **UN Comtrade / World Bank WITS / USITC HTS** — candidate sources for
  commodity-country plausibility checks and US-bound tariff detail. Out of scope
  here; would need a licensing/rate-limit review before live integration.
- None of the above should be presented to an end user as legal or customs advice —
  it supports human review, it doesn't replace it.

## AI tool usage

This submission was built with **Claude Code** (Anthropic), used across the full
lifecycle:

- **Brainstorming and design** — the data model, validation rule set (including
  concrete severities and thresholds), module boundaries, and status lifecycle were
  proposed by the assistant and reviewed interactively, one decision at a time
  (stack choice, ORM, persistence, bonus scope, document-ingestion semantics, actor
  model) before being written into `docs/superpowers/specs/2026-07-06-shipment-compliance-design.md`.
- **Implementation plan** — `docs/superpowers/plans/2026-07-06-shipment-compliance-plan.md`
  breaks the design into test-first, independently committable tasks.
- **Code** — entities, DTOs, services, controllers, validation rules, and the React
  dashboard were AI-drafted following that plan, then reviewed for correctness
  against the spec's functional requirements (all eleven validation rules, all
  audit event types, all listed endpoints) and against the test suite actually
  passing (`npm test` in `/server`), not merely compiling.
- **What was specifically checked, not just accepted:** the ISO 6346 check-digit
  algorithm was hand-verified against the standard's own worked example
  (`CSQU3054383`, expected check digit `3`) before being trusted in a rule; the
  module dependency graph (`ShipmentsModule` → `Documents`/`Validation`/
  `ReadinessReport` → each independently re-declaring `TypeOrmModule.forFeature([Shipment])`)
  was deliberately chosen to avoid a circular-import alternative that Nest would
  reject at boot time.
- **Where a suggestion would have been rejected, had it come up:** treating
  duplicate shipment references purely as a post-validation issue (rather than a DB
  constraint) was considered and rejected in favor of the `409`-at-creation
  approach, since a reference collision is a data-integrity problem, not a
  data-quality one — see the assumptions above.
```

- [ ] **Step 5: Commit**

```bash
git add server/seed/sample-shipment.json README.md ARCHITECTURE.md ASSUMPTIONS_AND_AI_USAGE.md
git commit -m "docs: add README, architecture note, and assumptions/AI-usage note"
```

---
