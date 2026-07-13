import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { OrderStatus, PaymentIntentStatus } from '../../../generated/prisma/client';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(private readonly prisma: PrismaService) {}

  async handleWebhook(payload: any) {
    const event = payload.event;
    this.logger.log(`Received webhook event: ${event}`);

    if (event === 'payment_intent.status_updated') {
      const { paymentIntentId, paymentStatus } = payload.data;
      this.logger.log(`Payment Intent ${paymentIntentId} status updated to ${paymentStatus}`);

      // Find local payment intent
      const payment = await this.prisma.paymentIntent.findUnique({
        where: { id: paymentIntentId },
      });

      if (!payment) {
        this.logger.warn(`Payment Intent ${paymentIntentId} not found in database. Skipping.`);
        return { status: 'ignored', reason: 'payment intent not found' };
      }

      // Ensure the payment has a terminal session associated with it
      if (!payment.terminalSessionId) {
        this.logger.warn(`Rejected webhook for ${paymentIntentId}: No terminal session was initiated for this payment.`);
        return { status: 'rejected', reason: 'No terminal session exists for this payment intent' };
      }

      let dbPaymentStatus: PaymentIntentStatus = PaymentIntentStatus.PENDING;
      let dbOrderStatus: OrderStatus | null = null;

      switch (paymentStatus) {
        case 'Captured':
          dbPaymentStatus = PaymentIntentStatus.CAPTURED;
          dbOrderStatus = OrderStatus.COMPLETED;
          break;
        case 'Authorized':
          dbPaymentStatus = PaymentIntentStatus.AUTHORIZED;
          break;
        case 'Canceled':
        case 'Expired':
          dbPaymentStatus = PaymentIntentStatus.CANCELLED;
          break;
        case 'Refunded':
          dbPaymentStatus = PaymentIntentStatus.REFUNDED;
          dbOrderStatus = OrderStatus.REFUNDED;
          break;
        case 'Failed':
          dbPaymentStatus = PaymentIntentStatus.FAILED;
          break;
      }

      // Update database transaction
      await this.prisma.$transaction(async (tx) => {
        await tx.paymentIntent.update({
          where: { id: paymentIntentId },
          data: { status: dbPaymentStatus },
        });

        if (dbOrderStatus) {
          await tx.order.update({
            where: { id: payment.orderId },
            data: { status: dbOrderStatus },
          });
          this.logger.log(`Order ${payment.orderId} updated to ${dbOrderStatus}`);
        }
      });

      return { status: 'success', paymentStatus: dbPaymentStatus, orderStatus: dbOrderStatus };
    }

    return { status: 'ignored', reason: 'unhandled event type' };
  }
}
