import { RuleContext, IRewardRule, RuleEvaluationResult } from './types';

const BOOST_RATE = 0.05;
const KICKSTART_WINDOW_MS = 24 * 60 * 60 * 1000;

export class NewUserKickstartRule implements IRewardRule {
  readonly id = 'new-user-kickstart';
  readonly name = 'New User Kickstart';

  evaluate(context: RuleContext): RuleEvaluationResult {
    const signedUpAt = new Date(context.user.signedUpAt);
    const now = context.clock.now();
    const elapsedMs = now.getTime() - signedUpAt.getTime();
    const applies = elapsedMs >= 0 && elapsedMs < KICKSTART_WINDOW_MS;

    if (applies) {
      const hoursAgo = Math.floor(elapsedMs / (60 * 60 * 1000));
      return {
        applies: true,
        boostRate: BOOST_RATE,
        reason: `Account created ${hoursAgo} hour(s) ago; within 24-hour New User Kickstart window (+5%).`,
      };
    }

    return {
      applies: false,
      boostRate: BOOST_RATE,
      reason: 'Account is outside the 24-hour New User Kickstart window.',
    };
  }
}
