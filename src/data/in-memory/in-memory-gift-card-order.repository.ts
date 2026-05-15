import { ConflictError } from '../../api/errors';
import { GiftCardOrder } from '../../domain/gift-card-order';
import { IGiftCardOrderRepository } from '../interfaces/gift-card-order-repository';

export class InMemoryGiftCardOrderRepository implements IGiftCardOrderRepository {
  private readonly store = new Map<string, GiftCardOrder>();

  async create(order: GiftCardOrder): Promise<GiftCardOrder> {
    if (this.store.has(order.orderId)) {
      throw new ConflictError(`Gift card order already exists: ${order.orderId}`);
    }
    this.store.set(order.orderId, order);
    return order;
  }

  async findById(orderId: string): Promise<GiftCardOrder | null> {
    return this.store.get(orderId) ?? null;
  }

  async findByUserId(userId: string): Promise<GiftCardOrder[]> {
    return [...this.store.values()].filter((order) => order.userId === userId);
  }
}
