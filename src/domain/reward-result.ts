export interface PromotionBoost {
  ruleId: string;
  ruleName: string;
  boostRate: number;
  reason: string;
}

export interface RewardCalculationResult {
  baseRewardRate: number;
  appliedBoosts: PromotionBoost[];
  finalRewardRate: number;
  evaluatedAt: string;
}
