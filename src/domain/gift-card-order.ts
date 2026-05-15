import { PaymentStatus } from './payment-status';

export interface GiftCardOrder {
  orderId: string;
  userId: string;
  createdAt: string;
  paymentStatus: PaymentStatus;
}
