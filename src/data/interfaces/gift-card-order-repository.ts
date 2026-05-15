import { GiftCardOrder } from '../../domain/gift-card-order';

export interface IGiftCardOrderRepository {
  create(order: GiftCardOrder): Promise<GiftCardOrder>;
  findById(orderId: string): Promise<GiftCardOrder | null>;
  findByUserId(userId: string): Promise<GiftCardOrder[]>;
}
