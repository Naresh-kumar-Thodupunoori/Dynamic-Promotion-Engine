import express, { Express } from 'express';
import { AppDependencies, createRepositories } from './data/app-dependencies';
import { createAdminRouter } from './api/routes/admin.routes';
import { createGiftCardOrderRouter } from './api/routes/gift-card-order.routes';
import { healthRouter } from './api/routes/health.routes';
import { createPartnerRouter } from './api/routes/partner.routes';
import { createUserRouter } from './api/routes/user.routes';
import { errorHandler } from './api/middleware/error-handler';

export function createApp(deps: AppDependencies = createRepositories()): Express {
  const app = express();

  app.use(express.json());
  app.use(healthRouter);
  app.use('/api/v1', createUserRouter(deps));
  app.use('/api/v1', createPartnerRouter(deps));
  app.use('/api/v1', createGiftCardOrderRouter(deps));
  app.use('/api/v1', createAdminRouter(deps));
  app.use(errorHandler);

  return app;
}
