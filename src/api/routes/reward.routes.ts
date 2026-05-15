import { Router } from 'express';
import { AppConfig } from '../../app-config';
import { RewardController } from '../controllers/reward.controller';
import { asyncHandler } from '../middleware/error-handler';

export function createRewardRouter(config: AppConfig): Router {
  const router = Router();
  const controller = new RewardController(config);

  router.post('/rewards/calculate', asyncHandler(controller.calculate));

  return router;
}
