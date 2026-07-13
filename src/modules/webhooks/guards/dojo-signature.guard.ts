import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import * as crypto from 'crypto';

@Injectable()
export class DojoSignatureGuard implements CanActivate {
  private readonly logger = new Logger(DojoSignatureGuard.name);

  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request & { rawBody?: Buffer }>();
    
    // Webhook secret from configuration
    const webhookSecret = this.configService.get<string>('DOJO_WEBHOOK_SECRET');
    if (!webhookSecret) {
      this.logger.error('DOJO_WEBHOOK_SECRET is not configured in the environment.');
      throw new UnauthorizedException('Webhook verification misconfigured');
    }

    // Retrieve Dojo-Signature header (case-insensitive)
    const signatureHeader = request.headers['dojo-signature'] as string;
    if (!signatureHeader) {
      this.logger.warn('Missing Dojo-Signature header in request.');
      throw new UnauthorizedException('Missing signature header');
    }

    const [algorithm, headerSignature] = signatureHeader.split('=');
    if (algorithm !== 'sha256' || !headerSignature) {
      this.logger.warn(`Invalid Dojo-Signature header format: ${signatureHeader}`);
      throw new UnauthorizedException('Invalid signature format');
    }

    const rawBody = request.rawBody;
    if (!rawBody) {
      this.logger.warn('Raw body buffer is missing. Ensure rawBody: true is enabled in main.ts.');
      throw new UnauthorizedException('Raw body not found');
    }

    // Compute HMAC-SHA256 hash of raw body using webhook secret
    const computedHash = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest();

    // Format computed hash to match Dojo-Signature format (uppercase hyphen-separated bytes, e.g. 4B-49-F8-FE...)
    const computedSignature = Array.from(computedHash)
      .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
      .join('-');

    // Compare using timingSafeEqual to prevent timing attacks.
    const computedSignatureBuf = Buffer.from(computedSignature, 'utf8');
    const headerSignatureBuf = Buffer.from(headerSignature.toUpperCase(), 'utf8');

    if (
      computedSignatureBuf.length !== headerSignatureBuf.length ||
      !crypto.timingSafeEqual(computedSignatureBuf, headerSignatureBuf)
    ) {
      this.logger.warn(`Signature mismatch. Computed: ${computedSignature}, Received: ${headerSignature}`);
      throw new UnauthorizedException('Invalid signature');
    }

    return true;
  }
}
