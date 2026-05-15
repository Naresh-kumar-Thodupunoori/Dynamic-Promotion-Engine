import { Router } from 'express';
import { AppDependencies } from '../../data/app-dependencies';
import { GiftCardOrderController } from '../controllers/gift-card-order.controller';
import { asyncHandler } from '../middleware/error-handler';

export function createGiftCardOrderRouter(deps: AppDependencies): Router {
  const router = Router();
  const controller = new GiftCardOrderController(deps);

  router.post('/gift-card-orders', asyncHandler(controller.create));
  router.get('/gift-card-orders/:orderId', asyncHandler(controller.getById));
  router.get(
    '/users/:userId/gift-card-orders',
    asyncHandler(controller.listByUserId),
  );

  return router;
}
