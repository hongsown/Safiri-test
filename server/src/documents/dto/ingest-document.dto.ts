import { IsObject } from 'class-validator';

export class IngestDocumentDto {
  @IsObject()
  rawPayload!: Record<string, any>;
}
