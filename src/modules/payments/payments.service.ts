import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { DojoService } from '../dojo/dojo.service';
import { PaymentIntentStatus } from '../../../generated/prisma/client';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dojoService: DojoService,
  ) {}

  /**
   * Create a Payment Intent for an order
   */
  async createPaymentIntentForOrder(orderId: string) {
    // 1. Fetch order
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${orderId} not found`);
    }

    if (order.status !== 'PENDING') {
      throw new BadRequestException(`Cannot create payment intent for order in status ${order.status}`);
    }

    // Check if there is already an active payment intent that isn't failed/cancelled
    const activePayment = order.payments.find(
      (p) => p.status !== 'CANCELLED' && p.status !== 'FAILED',
    );

    if (activePayment) {
      return activePayment; // Return existing payment intent if already created
    }

    // 2. Call Dojo API to create Payment Intent
    const dojoIntent = await this.dojoService.createPaymentIntent(
      order.amount,
      order.currency,
      order.id, // reference
    );

    // 3. Save Payment Intent to local database
    const paymentIntent = await this.prisma.paymentIntent.create({
      data: {
        id: dojoIntent.id,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        status: PaymentIntentStatus.PENDING,
      },
    });

    return paymentIntent;
  }

  /**
   * Get payment intent status from Dojo and sync it locally
   */
  async syncPaymentIntentStatus(paymentIntentId: string) {
    const payment = await this.prisma.paymentIntent.findUnique({
      where: { id: paymentIntentId },
    });

    if (!payment) {
      throw new NotFoundException(`Payment Intent with ID ${paymentIntentId} not found`);
    }

    const dojoIntent = await this.dojoService.getPaymentIntent(paymentIntentId);

    // Map Dojo status to our local status
    // Dojo statuses: Created, Authorized, Captured, Reversed, Refunded, Canceled, Failed, Expired, etc.
    let localStatus: PaymentIntentStatus = PaymentIntentStatus.PENDING;

    switch (dojoIntent.status) {
      case 'Created':
        localStatus = PaymentIntentStatus.PENDING;
        break;
      case 'Authorized':
        localStatus = PaymentIntentStatus.AUTHORIZED;
        break;
      case 'Captured':
        localStatus = PaymentIntentStatus.CAPTURED;
        break;
      case 'Canceled':
      case 'Expired':
        localStatus = PaymentIntentStatus.CANCELLED;
        break;
      case 'Refunded':
        localStatus = PaymentIntentStatus.REFUNDED;
        break;
      case 'Failed':
        localStatus = PaymentIntentStatus.FAILED;
        break;
    }

    return await this.prisma.paymentIntent.update({
      where: { id: paymentIntentId },
      data: { status: localStatus },
    });
  }
}
