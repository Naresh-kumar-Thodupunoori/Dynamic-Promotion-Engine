import { z } from 'zod';
import { PAYMENT_STATUSES } from '../domain/payment-status';

export const CreateGiftCardOrderSchema = z.object({
  orderId: z.string().min(1),
  userId: z.string().min(1),
  createdAt: z.string().datetime(),
  paymentStatus: z.enum(PAYMENT_STATUSES),
});

export type CreateGiftCardOrderInput = z.infer<typeof CreateGiftCardOrderSchema>;
