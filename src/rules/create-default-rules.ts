import { DealCloserRule } from './deal-closer.rule';
import { FlashBoostRule } from './flash-boost.rule';
import { NewUserKickstartRule } from './new-user-kickstart.rule';
import { IRewardRule } from './types';

export function createDefaultRules(): IRewardRule[] {
  return [new NewUserKickstartRule(), new FlashBoostRule(), new DealCloserRule()];
}
