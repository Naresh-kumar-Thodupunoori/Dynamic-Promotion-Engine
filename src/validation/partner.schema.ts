import { z } from 'zod';

export const CreatePartnerSchema = z.object({
  partnerId: z.string().min(1),
  baseRewardRate: z.number().min(0).max(1),
});

export type CreatePartnerInput = z.infer<typeof CreatePartnerSchema>;
