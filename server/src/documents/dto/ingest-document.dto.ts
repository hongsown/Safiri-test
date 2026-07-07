import { IsObject, IsOptional, IsString } from 'class-validator';

export class IngestDocumentDto {
  @IsOptional()
  @IsString()
  source?: string;

  @IsObject()
  rawPayload!: Record<string, any>;
}
