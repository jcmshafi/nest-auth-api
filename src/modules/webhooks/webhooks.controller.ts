import { Controller, Post, Body, UseGuards, HttpCode } from '@nestjs/common';
import { WebhooksService } from './webhooks.service';
import { DojoSignatureGuard } from './guards/dojo-signature.guard';

@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @Post('dojo')
  @HttpCode(200)
  @UseGuards(DojoSignatureGuard)
  async handleDojoWebhook(@Body() payload: any) {
    return await this.webhooksService.handleWebhook(payload);
  }
}
