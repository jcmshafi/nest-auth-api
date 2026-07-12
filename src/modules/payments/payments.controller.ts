import { Controller, HttpCode, Param, Post, Get } from '@nestjs/common';
import { PaymentsService } from './payments.service';

@Controller()
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('orders/:id/payment-intent')
  @HttpCode(201)
  async createPaymentIntent(@Param('id') orderId: string) {
    return await this.paymentsService.createPaymentIntentForOrder(orderId);
  }

  @Get('payments/:id/sync')
  async syncPaymentIntent(@Param('id') paymentIntentId: string) {
    return await this.paymentsService.syncPaymentIntentStatus(paymentIntentId);
  }
}
