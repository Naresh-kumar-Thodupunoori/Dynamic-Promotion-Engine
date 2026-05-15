import { PartnerContext } from '../domain/partner';
import { toIsoStringInLocal } from './local-time';
import { PromotionBoost, RewardCalculationResult } from '../domain/reward-result';
import { UserContext } from '../domain/user';
import { buildRuleContext, RuleDependencies } from '../rules/rule-context';
import { IRewardRule } from '../rules/types';

export class PromotionEngine {
  constructor(private readonly rules: readonly IRewardRule[]) {}

  async calculate(
    user: UserContext,
    partner: PartnerContext,
    deps: RuleDependencies,
  ): Promise<RewardCalculationResult> {
    const context = buildRuleContext(user, partner, deps);
    const appliedBoosts: PromotionBoost[] = [];

    for (const rule of this.rules) {
      const result = await rule.evaluate(context);
      if (result.applies) {
        appliedBoosts.push({
          ruleId: rule.id,
          ruleName: rule.name,
          boostRate: result.boostRate,
          reason: result.reason,
        });
      }
    }

    const totalBoost = appliedBoosts.reduce((sum, boost) => sum + boost.boostRate, 0);
    const finalRewardRate = partner.baseRewardRate + totalBoost;

    return {
      baseRewardRate: partner.baseRewardRate,
      appliedBoosts,
      finalRewardRate,
      evaluatedAt: toIsoStringInLocal(deps.clock.now()),
    };
  }
}
