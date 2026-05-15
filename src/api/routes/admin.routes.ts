import { Router } from 'express';
import { AppDependencies } from '../../data/app-dependencies';
import { AdminController } from '../controllers/admin.controller';
import { asyncHandler } from '../middleware/error-handler';

export function createAdminRouter(deps: AppDependencies): Router {
  const router = Router();
  const controller = new AdminController(deps);

  router.post('/admin/seed', asyncHandler(controller.seed));

  return router;
}
