import { Router } from 'express';
import { AppDependencies } from '../../data/app-dependencies';
import { PartnerController } from '../controllers/partner.controller';
import { asyncHandler } from '../middleware/error-handler';

export function createPartnerRouter(deps: AppDependencies): Router {
  const router = Router();
  const controller = new PartnerController(deps);

  router.post('/partners', asyncHandler(controller.create));
  router.get('/partners/:partnerId', asyncHandler(controller.getById));

  return router;
}
