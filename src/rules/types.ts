import { IGiftCardOrderRepository } from '../data/interfaces/gift-card-order-repository';
import { IClock } from '../engine/clock';
import { PartnerContext } from '../domain/partner';
import { UserContext } from '../domain/user';

export interface RuleContext {
  user: UserContext;
  partner: PartnerContext;
  clock: IClock;
  giftCardOrders: IGiftCardOrderRepository;
}

export interface RuleEvaluationResult {
  applies: boolean;
  boostRate: number;
  reason: string;
}

export interface IRewardRule {
  readonly id: string;
  readonly name: string;
  readonly priority?: number;
  evaluate(
    context: RuleContext,
  ): RuleEvaluationResult | Promise<RuleEvaluationResult>;
}
