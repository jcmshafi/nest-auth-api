import { z } from 'zod';

export const createOrderSchema = z.object({
  restaurantId: z.string().min(1, 'restaurantId is required'),
  amount: z.number().int().positive('Amount must be a positive integer representing minor units (e.g. pence/cents)'),
  currency: z.string().length(3, 'Currency must be 3 characters long (e.g. GBP)').default('GBP'),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
