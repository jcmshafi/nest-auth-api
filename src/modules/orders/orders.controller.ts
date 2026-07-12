import { Body, Controller, Get, HttpCode, Param, Post, Put, UsePipes } from '@nestjs/common';
import { ZodValidationPipe } from 'src/common/pipes/zod-validation.pipe';
import { CreateOrderInput, createOrderSchema } from './orders.schema';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @HttpCode(201)
  @UsePipes(new ZodValidationPipe(createOrderSchema))
  async create(@Body() data: CreateOrderInput) {
    return await this.ordersService.create(data);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return await this.ordersService.findOne(id);
  }

  @Put(':id/cancel')
  async cancel(@Param('id') id: string) {
    return await this.ordersService.cancel(id);
  }
}
