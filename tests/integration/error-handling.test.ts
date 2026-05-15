import request from 'supertest';
import { createApp } from '../../src/app';
import { createAppConfig } from '../../src/app-config';
import { createRepositories } from '../../src/data/app-dependencies';
import { PromotionEngine } from '../../src/engine/promotion-engine';
import { FixedClock } from '../../src/engine/clock';

describe('Error handling', () => {
  it('returns 500 when calculate throws an unexpected error', async () => {
    const deps = createRepositories();
    const signedUpAt = '2026-05-15T10:00:00.000Z';

    await deps.users.create({ userId: 'user-500', signedUpAt });
    await deps.partners.create({ partnerId: 'partner-500', baseRewardRate: 0.02 });

    const failingEngine = {
      calculate: jest.fn().mockRejectedValue(new Error('engine failure')),
    } as unknown as PromotionEngine;

    const app = createApp(
      createAppConfig(deps, {
        clock: new FixedClock(new Date('2026-05-15T21:00:00.000Z')),
        engine: failingEngine,
      }),
    );

    const res = await request(app)
      .post('/api/v1/rewards/calculate')
      .send({ userId: 'user-500', partnerId: 'partner-500' });

    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Internal server error');
    expect(failingEngine.calculate).toHaveBeenCalled();
  });
});
