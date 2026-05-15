import { IClock } from '../engine/clock';
import { PartnerContext } from '../domain/partner';
import { UserContext } from '../domain/user';
import { IGiftCardOrderRepository } from '../data/interfaces/gift-card-order-repository';
import { RuleContext } from './types';

export type { RuleContext } from './types';

export interface RuleDependencies {
  clock: IClock;
  giftCardOrders: IGiftCardOrderRepository;
}

export function buildRuleContext(
  user: UserContext,
  partner: PartnerContext,
  deps: RuleDependencies,
): RuleContext {
  return {
    user,
    partner,
    clock: deps.clock,
    giftCardOrders: deps.giftCardOrders,
  };
}
