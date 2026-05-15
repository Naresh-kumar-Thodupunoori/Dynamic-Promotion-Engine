import { FixedClock } from '../../../src/engine/clock';
import { FlashBoostRule } from '../../../src/rules/flash-boost.rule';
import { buildTestRuleContext } from '../../helpers/rule-context.factory';

describe('FlashBoostRule', () => {
  const rule = new FlashBoostRule();
  const user = { userId: 'u1', signedUpAt: '2026-01-01T00:00:00.000Z' };
  const partner = { partnerId: 'p1', baseRewardRate: 0.02 };

  function context(localDate: Date) {
    return buildTestRuleContext(user, partner, new FixedClock(localDate));
  }

  it.each([
    [new Date(2026, 4, 15, 19, 59, 0), false],
    [new Date(2026, 4, 15, 20, 0, 0), true],
    [new Date(2026, 4, 15, 22, 30, 0), true],
    [new Date(2026, 4, 15, 23, 0, 0), false],
    [new Date(2026, 4, 15, 23, 1, 0), false],
  ])('at local %s applies=%s', (localDate, expected) => {
    const result = rule.evaluate(context(localDate));
    expect(result.applies).toBe(expected);
    if (expected) {
      expect(result.boostRate).toBe(0.1);
    }
  });
});
