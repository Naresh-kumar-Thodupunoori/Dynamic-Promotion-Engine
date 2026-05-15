import { createRepositories } from '../../../src/data/app-dependencies';
import { FixedClock } from '../../../src/engine/clock';
import { DealCloserRule } from '../../../src/rules/deal-closer.rule';
import { buildTestRuleContext } from '../../helpers/rule-context.factory';

describe('DealCloserRule', () => {
  const rule = new DealCloserRule();
  const user = { userId: 'u1', signedUpAt: '2026-01-01T00:00:00.000Z' };
  const partner = { partnerId: 'p1', baseRewardRate: 0.02 };
  const clock = new FixedClock(new Date('2026-05-15T12:00:00.000Z'));

  async function contextWithOrders(
    orders: Array<{
      orderId: string;
      paymentStatus: 'pending' | 'completed';
    }>,
  ) {
    const repos = createRepositories();
    for (const order of orders) {
      await repos.giftCardOrders.create({
        orderId: order.orderId,
        userId: user.userId,
        createdAt: '2026-05-15T10:00:00.000Z',
        paymentStatus: order.paymentStatus,
      });
    }
    return buildTestRuleContext(user, partner, clock, repos);
  }

  it('does not apply with no orders', async () => {
    const ctx = await contextWithOrders([]);
    const result = await rule.evaluate(ctx);
    expect(result.applies).toBe(false);
  });

  it('applies with a pending order', async () => {
    const ctx = await contextWithOrders([{ orderId: 'o1', paymentStatus: 'pending' }]);
    const result = await rule.evaluate(ctx);
    expect(result.applies).toBe(true);
    expect(result.boostRate).toBe(0.03);
    expect(result.reason).toContain('o1');
  });

  it('does not apply when only completed orders exist', async () => {
    const ctx = await contextWithOrders([{ orderId: 'o1', paymentStatus: 'completed' }]);
    const result = await rule.evaluate(ctx);
    expect(result.applies).toBe(false);
  });

  it('applies when pending and completed orders both exist', async () => {
    const ctx = await contextWithOrders([
      { orderId: 'o1', paymentStatus: 'completed' },
      { orderId: 'o2', paymentStatus: 'pending' },
    ]);
    const result = await rule.evaluate(ctx);
    expect(result.applies).toBe(true);
    expect(result.reason).toContain('o2');
  });

  it('applies for repeat buyer: first order completed, second order pending', async () => {
    const ctx = await contextWithOrders([
      { orderId: 'order-completed-repeat-001', paymentStatus: 'completed' },
      { orderId: 'order-pending-repeat-002', paymentStatus: 'pending' },
    ]);
    const result = await rule.evaluate(ctx);
    expect(result.applies).toBe(true);
    expect(result.reason).toContain('order-pending-repeat-002');
  });
});
