import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

@Injectable()
export class DojoService {
  private readonly logger = new Logger(DojoService.name);
  private readonly client: AxiosInstance;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('DOJO_API_KEY');
    const apiVersion = this.configService.get<string>('DOJO_API_VERSION', '2024-02-05');
    const softwareHouseId = this.configService.get<string>('DOJO_SOFTWARE_HOUSE_ID', 'softwareHouse1');
    const resellerId = this.configService.get<string>('DOJO_RESELLER_ID', 'reseller1');

    this.client = axios.create({
      baseURL: 'https://api.dojo.tech/',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${apiKey}`,
        'version': apiVersion,
        'software-house-id': softwareHouseId,
        'reseller-id': resellerId,
      },
    });

    // Request logger interceptor
    this.client.interceptors.request.use((config) => {
      this.logger.log(`Dojo API Request: ${config.method?.toUpperCase()} ${config.url}`);
      return config;
    });

    // Response logger interceptor
    this.client.interceptors.response.use(
      (response) => {
        this.logger.log(`Dojo API Response Status: ${response.status} from ${response.config.url}`);
        return response;
      },
      (error) => {
        const errorData = error.response?.data;
        this.logger.error(
          `Dojo API Error: ${error.message} - Response: ${JSON.stringify(errorData || '')}`,
        );
        throw error;
      },
    );
  }

  /**
   * Create a payment intent in Dojo.
   * @param amount Minor units (e.g. 1000 pence for £10.00)
   * @param currencyCode e.g., 'GBP'
   * @param reference Unique order reference
   */
  async createPaymentIntent(amount: number, currencyCode: string, reference: string) {
    const response = await this.client.post('/payment-intents', {
      amount: {
        value: amount,
        currencyCode: currencyCode,
      },
      reference: reference,
      paymentMethods: ['Card', 'Wallet'],
    });
    return response.data;
  }

  /**
   * Get a payment intent from Dojo by ID.
   */
  async getPaymentIntent(id: string) {
    const response = await this.client.get(`/payment-intents/${id}`);
    return response.data;
  }

  /**
   * Delete/Cancel a payment intent.
   * (Only works before authorization; status must be Created)
   */
  async deletePaymentIntent(id: string) {
    const response = await this.client.delete(`/payment-intents/${id}`);
    return response.data;
  }

  /**
   * Refund a captured payment intent.
   * @param id The payment intent ID
   * @param amount Minor units to refund
   * @param idempotencyKey Key to ensure operation is not repeated
   */
  async refundPaymentIntent(id: string, amount: number, idempotencyKey: string) {
    const response = await this.client.post(
      `/payment-intents/${id}/refunds`,
      {
        amount: {
          value: amount,
        },
      },
      {
        headers: {
          'idempotency-key': idempotencyKey,
        },
      },
    );
    return response.data;
  }

  /**
   * Fetch active terminals
   */
  async getTerminals() {
    const response = await this.client.get('/terminals');
    return response.data;
  }

  /**
   * Create a terminal session (trigger terminal UI to display amount)
   */
  async createTerminalSession(terminalId: string, paymentIntentId: string) {
    const response = await this.client.post('/terminal-sessions', {
      terminalId,
      details: {
        sessionType: 'Sale',
        sale: {
          paymentIntentId,
        },
      },
    });
    return response.data;
  }

  /**
   * Cancel a terminal session
   */
  async cancelTerminalSession(terminalSessionId: string) {
    const response = await this.client.put(`/terminal-sessions/${terminalSessionId}/cancel`);
    return response.data;
  }
}
