import express, { Express } from 'express';
import { AppConfig, createAppConfig } from './app-config';
import { createAdminRouter } from './api/routes/admin.routes';
import { createGiftCardOrderRouter } from './api/routes/gift-card-order.routes';
import { healthRouter } from './api/routes/health.routes';
import { createPartnerRouter } from './api/routes/partner.routes';
import { createRewardRouter } from './api/routes/reward.routes';
import { createUserRouter } from './api/routes/user.routes';
import { errorHandler } from './api/middleware/error-handler';

export function createApp(config: AppConfig = createAppConfig()): Express {
  const app = express();

  app.use(express.json());
  app.use(healthRouter);
  app.use('/api/v1', createUserRouter(config.deps));
  app.use('/api/v1', createPartnerRouter(config.deps));
  app.use('/api/v1', createGiftCardOrderRouter(config.deps));
  app.use('/api/v1', createAdminRouter(config.deps));
  app.use('/api/v1', createRewardRouter(config));
  app.use(errorHandler);

  return app;
}
