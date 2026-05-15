import { RuleContext, IRewardRule, RuleEvaluationResult } from './types';

const BOOST_RATE = 0.1;
const FLASH_START_HOUR_UTC = 20;
const FLASH_END_HOUR_UTC = 23;

export class FlashBoostRule implements IRewardRule {
  readonly id = 'flash-boost';
  readonly name = 'Flash Boost';

  evaluate(context: RuleContext): RuleEvaluationResult {
    const now = context.clock.now();
    const hourUtc = now.getUTCHours();
    const applies = hourUtc >= FLASH_START_HOUR_UTC && hourUtc < FLASH_END_HOUR_UTC;

    if (applies) {
      return {
        applies: true,
        boostRate: BOOST_RATE,
        reason: `Current time ${hourUtc}:00 UTC is within Flash Boost window (20:00–23:00 UTC, end exclusive) (+10%).`,
      };
    }

    return {
      applies: false,
      boostRate: BOOST_RATE,
      reason: `Current time ${hourUtc}:00 UTC is outside Flash Boost window (20:00–23:00 UTC).`,
    };
  }
}
