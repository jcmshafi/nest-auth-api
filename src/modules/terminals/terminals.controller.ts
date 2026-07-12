import { Controller, Get, Post, Put, Body, Param, HttpCode } from '@nestjs/common';
import { TerminalsService } from './terminals.service';

@Controller()
export class TerminalsController {
  constructor(private readonly terminalsService: TerminalsService) {}

  @Get('terminals')
  async getTerminals() {
    return await this.terminalsService.getTerminals();
  }

  @Post('payments/:paymentIntentId/terminal-session')
  @HttpCode(201)
  async createSession(
    @Param('paymentIntentId') paymentIntentId: string,
    @Body('terminalId') terminalId: string,
  ) {
    return await this.terminalsService.createSession(terminalId, paymentIntentId);
  }

  @Put('terminal-sessions/:id/cancel')
  async cancelSession(@Param('id') terminalSessionId: string) {
    return await this.terminalsService.cancelSession(terminalSessionId);
  }
}
