import { Router } from 'express';
import { AppDependencies } from '../../data/app-dependencies';
import { UserController } from '../controllers/user.controller';
import { asyncHandler } from '../middleware/error-handler';

export function createUserRouter(deps: AppDependencies): Router {
  const router = Router();
  const controller = new UserController(deps);

  router.post('/users', asyncHandler(controller.create));
  router.get('/users/:userId', asyncHandler(controller.getById));

  return router;
}
