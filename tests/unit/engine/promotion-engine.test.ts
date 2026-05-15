import { createRepositories } from '../../../src/data/app-dependencies';
import { FixedClock } from '../../../src/engine/clock';
import { toIsoStringInLocal } from '../../../src/engine/local-time';
import { PromotionEngine } from '../../../src/engine/promotion-engine';
import { IRewardRule, RuleContext, RuleEvaluationResult } from '../../../src/rules/types';
import { MockRule } from '../../helpers/mock-rule';

describe('PromotionEngine', () => {
  const user = {
    userId: 'user-1',
    signedUpAt: '2026-05-15T10:00:00.000Z',
  };

  const partner = {
    partnerId: 'partner-1',
    baseRewardRate: 0.02,
  };

  const fixedNow = new Date(2026, 4, 15, 21, 0, 0);
  const evaluatedAt = toIsoStringInLocal(fixedNow);

  function createDeps() {
    const repos = createRepositories();
    return {
      clock: new FixedClock(fixedNow),
      giftCardOrders: repos.giftCardOrders,
    };
  }

  it('returns base rate when no rules apply', async () => {
    const engine = new PromotionEngine([
      new MockRule('rule-a', 'Rule A', { applies: false, boostRate: 0.05 }),
    ]);

    const result = await engine.calculate(user, partner, createDeps());

    expect(result.baseRewardRate).toBe(0.02);
    expect(result.appliedBoosts).toEqual([]);
    expect(result.finalRewardRate).toBe(0.02);
    expect(result.evaluatedAt).toBe(evaluatedAt);
  });

  it('sums a single applied boost', async () => {
    const engine = new PromotionEngine([
      new MockRule('rule-a', 'Rule A', { applies: true, boostRate: 0.05 }),
    ]);

    const result = await engine.calculate(user, partner, createDeps());

    expect(result.appliedBoosts).toHaveLength(1);
    expect(result.appliedBoosts[0]).toMatchObject({
      ruleId: 'rule-a',
      ruleName: 'Rule A',
      boostRate: 0.05,
    });
    expect(result.finalRewardRate).toBe(0.07);
  });

  it('sums multiple applied boosts additively', async () => {
    const engine = new PromotionEngine([
      new MockRule('rule-a', 'Rule A', { applies: true, boostRate: 0.05 }),
      new MockRule('rule-b', 'Rule B', { applies: true, boostRate: 0.1 }),
      new MockRule('rule-c', 'Rule C', { applies: false, boostRate: 0.03 }),
    ]);

    const result = await engine.calculate(user, partner, createDeps());

    expect(result.appliedBoosts).toHaveLength(2);
    expect(result.finalRewardRate).toBeCloseTo(0.17);
  });

  it('produces the same final rate regardless of rule registration order', async () => {
    const rules = [
      new MockRule('rule-a', 'Rule A', { applies: true, boostRate: 0.05 }),
      new MockRule('rule-b', 'Rule B', { applies: true, boostRate: 0.1 }),
    ];

    const forward = await new PromotionEngine(rules).calculate(
      user,
      partner,
      createDeps(),
    );
    const reverse = await new PromotionEngine([...rules].reverse()).calculate(
      user,
      partner,
      createDeps(),
    );

    expect(forward.finalRewardRate).toBe(reverse.finalRewardRate);
    expect(forward.appliedBoosts).toHaveLength(2);
    expect(reverse.appliedBoosts).toHaveLength(2);
  });

  it('supports async rule evaluation', async () => {
    class AsyncRule implements IRewardRule {
      readonly id = 'async-rule';
      readonly name = 'Async Rule';

      async evaluate(_context: RuleContext): Promise<RuleEvaluationResult> {
        return {
          applies: true,
          boostRate: 0.03,
          reason: 'Async rule applied',
        };
      }
    }

    const engine = new PromotionEngine([new AsyncRule()]);
    const result = await engine.calculate(user, partner, createDeps());

    expect(result.finalRewardRate).toBe(0.05);
    expect(result.appliedBoosts[0].reason).toBe('Async rule applied');
  });

  it('does not require modifying the engine to add rules', async () => {
    const engineWithOneRule = new PromotionEngine([
      new MockRule('only', 'Only Rule', { applies: true, boostRate: 0.01 }),
    ]);
    const engineWithTwoRules = new PromotionEngine([
      new MockRule('only', 'Only Rule', { applies: true, boostRate: 0.01 }),
      new MockRule('extra', 'Extra Rule', { applies: true, boostRate: 0.02 }),
    ]);

    const one = await engineWithOneRule.calculate(user, partner, createDeps());
    const two = await engineWithTwoRules.calculate(user, partner, createDeps());

    expect(two.finalRewardRate).toBeGreaterThan(one.finalRewardRate);
    expect(two.appliedBoosts).toHaveLength(2);
  });
});
