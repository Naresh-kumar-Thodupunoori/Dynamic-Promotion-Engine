import { FixedClock } from '../../../src/engine/clock';
import { FlashBoostRule } from '../../../src/rules/flash-boost.rule';
import { buildTestRuleContext } from '../../helpers/rule-context.factory';

describe('FlashBoostRule', () => {
  const rule = new FlashBoostRule();
  const user = { userId: 'u1', signedUpAt: '2026-01-01T00:00:00.000Z' };
  const partner = { partnerId: 'p1', baseRewardRate: 0.02 };

  function context(isoTime: string) {
    return buildTestRuleContext(user, partner, new FixedClock(new Date(isoTime)));
  }

  it.each([
    ['2026-05-15T19:59:00.000Z', false],
    ['2026-05-15T20:00:00.000Z', true],
    ['2026-05-15T22:30:00.000Z', true],
    ['2026-05-15T23:00:00.000Z', false],
    ['2026-05-15T23:01:00.000Z', false],
  ])('at %s applies=%s', (isoTime, expected) => {
    const result = rule.evaluate(context(isoTime));
    expect(result.applies).toBe(expected);
    if (expected) {
      expect(result.boostRate).toBe(0.1);
    }
  });
});
