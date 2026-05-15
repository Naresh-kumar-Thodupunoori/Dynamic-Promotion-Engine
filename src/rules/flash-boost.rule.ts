import { formatLocalTime, getHourInLocal, getLocalTimeZone } from '../engine/local-time';
import { RuleContext, IRewardRule, RuleEvaluationResult } from './types';

const BOOST_RATE = 0.1;
const FLASH_START_HOUR = 20;
const FLASH_END_HOUR = 23;

export class FlashBoostRule implements IRewardRule {
  readonly id = 'flash-boost';
  readonly name = 'Flash Boost';

  evaluate(context: RuleContext): RuleEvaluationResult {
    const now = context.clock.now();
    const hourLocal = getHourInLocal(now);
    const timeLocal = formatLocalTime(now);
    const timeZone = getLocalTimeZone();
    const applies = hourLocal >= FLASH_START_HOUR && hourLocal < FLASH_END_HOUR;
    const windowLabel = `20:00–23:00 local time (${timeZone}, end exclusive)`;

    if (applies) {
      return {
        applies: true,
        boostRate: BOOST_RATE,
        reason: `Current time ${timeLocal} local is within Flash Boost window (${windowLabel}) (+10%).`,
      };
    }

    return {
      applies: false,
      boostRate: BOOST_RATE,
      reason: `Current time ${timeLocal} local is outside Flash Boost window (${windowLabel}).`,
    };
  }
}
