import { Response } from 'express';
import { AppDependencies } from '../../data/app-dependencies';
import { seedDatabase } from '../../data/in-memory/seed';

export class AdminController {
  constructor(private readonly deps: AppDependencies) {}

  seed = async (_req: unknown, res: Response): Promise<void> => {
    const result = await seedDatabase(this.deps);
    res.json({
      message: 'Seed completed',
      ...result,
    });
  };
}
