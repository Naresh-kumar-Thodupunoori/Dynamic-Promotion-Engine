export const PAYMENT_STATUSES = ['pending', 'completed'] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
