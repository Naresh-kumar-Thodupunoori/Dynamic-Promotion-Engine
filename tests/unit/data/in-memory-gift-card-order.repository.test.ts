import { ConflictError } from '../../../src/api/errors';
import { InMemoryGiftCardOrderRepository } from '../../../src/data/in-memory/in-memory-gift-card-order.repository';

describe('InMemoryGiftCardOrderRepository', () => {
  const order = {
    orderId: 'order-1',
    userId: 'user-1',
    createdAt: '2026-05-15T10:00:00.000Z',
    paymentStatus: 'pending' as const,
  };

  it('creates and finds an order', async () => {
    const repo = new InMemoryGiftCardOrderRepository();
    await repo.create(order);

    expect(await repo.findById('order-1')).toEqual(order);
  });

  it('throws ConflictError on duplicate create', async () => {
    const repo = new InMemoryGiftCardOrderRepository();
    await repo.create(order);

    await expect(repo.create(order)).rejects.toThrow(ConflictError);
  });

  it('finds orders by userId', async () => {
    const repo = new InMemoryGiftCardOrderRepository();
    await repo.create(order);
    await repo.create({
      ...order,
      orderId: 'order-2',
    });
    await repo.create({
      ...order,
      orderId: 'order-3',
      userId: 'user-2',
    });

    const userOrders = await repo.findByUserId('user-1');
    expect(userOrders).toHaveLength(2);
    expect(userOrders.map((o) => o.orderId).sort()).toEqual(['order-1', 'order-2']);
  });
});

describe('seedDatabase', () => {
  it('is idempotent', async () => {
    const { seedDatabase } = await import('../../../src/data/in-memory/seed');
    const { createRepositories } = await import('../../../src/data/app-dependencies');
    const deps = createRepositories();
    const fixedNow = new Date('2026-05-15T12:00:00.000Z');

    const first = await seedDatabase(deps, fixedNow);
    expect(first.usersCreated).toBe(4);
    expect(first.partnersCreated).toBe(1);
    expect(first.ordersCreated).toBe(3);

    const second = await seedDatabase(deps, fixedNow);
    expect(second.usersCreated).toBe(0);
    expect(second.partnersCreated).toBe(0);
    expect(second.ordersCreated).toBe(0);
  });
});
