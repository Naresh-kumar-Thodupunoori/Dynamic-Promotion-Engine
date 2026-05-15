import { z } from 'zod';

export const CalculateRewardRequestSchema = z.object({
  userId: z.string().min(1),
  partnerId: z.string().min(1),
});

export const PromotionBoostSchema = z.object({
  ruleId: z.string(),
  ruleName: z.string(),
  boostRate: z.number().min(0).max(1),
  reason: z.string(),
});

export const CalculateRewardResponseSchema = z.object({
  baseRewardRate: z.number().min(0),
  appliedBoosts: z.array(PromotionBoostSchema),
  finalRewardRate: z.number().min(0),
  evaluatedAt: z.string().datetime({ offset: true }),
});

export type CalculateRewardRequest = z.infer<typeof CalculateRewardRequestSchema>;
export type CalculateRewardResponse = z.infer<typeof CalculateRewardResponseSchema>;
