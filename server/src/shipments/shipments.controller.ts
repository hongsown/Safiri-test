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
