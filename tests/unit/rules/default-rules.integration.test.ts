import { createRepositories } from '../../../src/data/app-dependencies';
import { FixedClock } from '../../../src/engine/clock';
import { PromotionEngine } from '../../../src/engine/promotion-engine';
import { createDefaultRules } from '../../../src/rules/create-default-rules';

describe('createDefaultRules + PromotionEngine', () => {
  it('applies all three rules when eligible', async () => {
    const repos = createRepositories();
    const now = new Date(2026, 4, 15, 21, 0, 0); // 21:00 local (flash window)
    const signedUpAt = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();

    const user = { userId: 'u1', signedUpAt };
    const partner = { partnerId: 'p1', baseRewardRate: 0.02 };

    await repos.giftCardOrders.create({
      orderId: 'order-1',
      userId: user.userId,
      createdAt: now.toISOString(),
      paymentStatus: 'pending',
    });

    const engine = new PromotionEngine(createDefaultRules());
    const result = await engine.calculate(user, partner, {
      clock: new FixedClock(now),
      giftCardOrders: repos.giftCardOrders,
    });

    expect(result.appliedBoosts).toHaveLength(3);
    expect(result.appliedBoosts.map((b) => b.ruleId).sort()).toEqual([
      'deal-closer',
      'flash-boost',
      'new-user-kickstart',
    ]);
    expect(result.finalRewardRate).toBeCloseTo(0.2);
  });

  it('applies no rules for ineligible user', async () => {
    const repos = createRepositories();
    const now = new Date(2026, 4, 15, 14, 0, 0);
    const signedUpAt = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const user = { userId: 'u1', signedUpAt };
    const partner = { partnerId: 'p1', baseRewardRate: 0.02 };

    const engine = new PromotionEngine(createDefaultRules());
    const result = await engine.calculate(user, partner, {
      clock: new FixedClock(now),
      giftCardOrders: repos.giftCardOrders,
    });

    expect(result.appliedBoosts).toHaveLength(0);
    expect(result.finalRewardRate).toBe(0.02);
  });
});
