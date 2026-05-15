import { Request, Response } from 'express';
import { NotFoundError } from '../errors';
import { AppConfig } from '../../app-config';
import { CalculateRewardRequestSchema } from '../../validation/reward-calculate.schema';

export class RewardController {
  constructor(private readonly config: AppConfig) {}

  calculate = async (req: Request, res: Response): Promise<void> => {
    const body = CalculateRewardRequestSchema.parse(req.body);

    const user = await this.config.deps.users.findById(body.userId);
    if (!user) {
      throw new NotFoundError(`User not found: ${body.userId}`);
    }

    const partner = await this.config.deps.partners.findById(body.partnerId);
    if (!partner) {
      throw new NotFoundError(`Partner not found: ${body.partnerId}`);
    }

    const result = await this.config.engine.calculate(user, partner, {
      clock: this.config.clock,
      giftCardOrders: this.config.deps.giftCardOrders,
    });

    res.json(result);
  };
}
