import { IsBoolean, IsDateString, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateShipmentDto {
  @IsString()
  @IsNotEmpty()
  shipmentReference!: string;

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
