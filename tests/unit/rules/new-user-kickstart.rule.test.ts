import { FixedClock } from '../../../src/engine/clock';
import { NewUserKickstartRule } from '../../../src/rules/new-user-kickstart.rule';
import { buildTestRuleContext } from '../../helpers/rule-context.factory';

describe('NewUserKickstartRule', () => {
  const rule = new NewUserKickstartRule();
  const partner = { partnerId: 'p1', baseRewardRate: 0.02 };
  const now = new Date('2026-05-15T12:00:00.000Z');

  function context(signedUpAt: Date) {
    return buildTestRuleContext(
      { userId: 'u1', signedUpAt: signedUpAt.toISOString() },
      partner,
      new FixedClock(now),
    );
  }

  it('applies when signed up 1 hour ago', () => {
    const signedUpAt = new Date(now.getTime() - 1 * 60 * 60 * 1000);
    const result = rule.evaluate(context(signedUpAt));
    expect(result.applies).toBe(true);
    expect(result.boostRate).toBe(0.05);
  });

  it('applies when signed up 23h 59m ago', () => {
    const signedUpAt = new Date(now.getTime() - (24 * 60 * 60 * 1000 - 60 * 1000));
    const result = rule.evaluate(context(signedUpAt));
    expect(result.applies).toBe(true);
  });

  it('does not apply exactly 24 hours after signup', () => {
    const signedUpAt = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const result = rule.evaluate(context(signedUpAt));
    expect(result.applies).toBe(false);
  });

  it('does not apply when signed up 25 hours ago', () => {
    const signedUpAt = new Date(now.getTime() - 25 * 60 * 60 * 1000);
    const result = rule.evaluate(context(signedUpAt));
    expect(result.applies).toBe(false);
  });
});
