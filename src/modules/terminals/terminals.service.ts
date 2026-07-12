import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { DojoService } from '../dojo/dojo.service';

@Injectable()
export class TerminalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dojoService: DojoService,
  ) {}

  /**
   * Get list of terminals
   */
  async getTerminals() {
    return await this.dojoService.getTerminals();
  }

  /**
   * Create a terminal session for a payment intent
   */
  async createSession(terminalId: string, paymentIntentId: string) {
    // 1. Check if the payment intent exists locally
    const payment = await this.prisma.paymentIntent.findUnique({
      where: { id: paymentIntentId },
    });

    if (!payment) {
      throw new NotFoundException(`Payment Intent with ID ${paymentIntentId} not found`);
    }

    // 2. Call Dojo API to create terminal session
    const session = await this.dojoService.createTerminalSession(terminalId, paymentIntentId);

    // 3. Update the local payment intent with the terminalSessionId
    await this.prisma.paymentIntent.update({
      where: { id: paymentIntentId },
      data: {
        terminalSessionId: session.id,
      },
    });

    return session;
  }

  /**
   * Cancel an active terminal session
   */
  async cancelSession(terminalSessionId: string) {
    // 1. Call Dojo API
    const response = await this.dojoService.cancelTerminalSession(terminalSessionId);

    // 2. Nullify the terminalSessionId in local PaymentIntents
    await this.prisma.paymentIntent.updateMany({
      where: { terminalSessionId },
      data: {
        terminalSessionId: null,
      },
    });

    return response;
  }
}
