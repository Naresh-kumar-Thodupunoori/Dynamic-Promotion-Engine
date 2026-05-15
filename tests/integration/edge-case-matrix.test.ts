/**
 * Edge-case matrix from docs/TESTING.md
 */
import request from 'supertest';
import { createApp } from '../../src/app';
import { createAppConfig } from '../../src/app-config';
import { createRepositories } from '../../src/data/app-dependencies';
import { seedDatabase } from '../../src/data/in-memory/seed';
import { FixedClock } from '../../src/engine/clock';

describe('Edge-case matrix', () => {
  function appAt(isoTime: string) {
    const fixedNow = new Date(isoTime);
    const deps = createRepositories();
    return {
      deps,
      fixedNow,
      app: createApp(createAppConfig(deps, { clock: new FixedClock(fixedNow) })),
    };
  }

  async function calculate(
    testApp: ReturnType<typeof appAt>['app'],
    userId: string,
    partnerId = 'partner-alpha',
  ) {
    const res = await request(testApp)
      .post('/api/v1/rewards/calculate')
      .send({ userId, partnerId });
    expect(res.status).toBe(200);
    return res.body.appliedBoosts.map((b: { ruleId: string }) => b.ruleId).sort();
  }

  it('#1 new user + flash hour + pending order → all three boosts', async () => {
    const { deps, app, fixedNow } = appAt('2026-05-15T21:00:00.000Z');
    await seedDatabase(deps, fixedNow);

    const ruleIds = await calculate(app, 'user-repeat-buyer-001');
    expect(ruleIds).toEqual(['deal-closer', 'flash-boost', 'new-user-kickstart']);
  });

  it('#2 old user + flash hour + no order → flash only', async () => {
    const { deps, app, fixedNow } = appAt('2026-05-15T21:00:00.000Z');
    await seedDatabase(deps, fixedNow);

    const ruleIds = await calculate(app, 'user-loyal-001');
    expect(ruleIds).toEqual(['flash-boost']);
  });

  it('#3 new user + noon + pending order → kickstart + deal closer', async () => {
    const { deps, app, fixedNow } = appAt('2026-05-15T12:00:00.000Z');
    await seedDatabase(deps, fixedNow);

    const ruleIds = await calculate(app, 'user-repeat-buyer-001');
    expect(ruleIds).toEqual(['deal-closer', 'new-user-kickstart']);
  });

  it('#4 old user + noon + no order → none', async () => {
    const { deps, app, fixedNow } = appAt('2026-05-15T12:00:00.000Z');
    await seedDatabase(deps, fixedNow);

    const ruleIds = await calculate(app, 'user-loyal-001');
    expect(ruleIds).toEqual([]);
  });

  it('#5 invalid userId → 404', async () => {
    const { deps, app, fixedNow } = appAt('2026-05-15T12:00:00.000Z');
    await seedDatabase(deps, fixedNow);

    const res = await request(app)
      .post('/api/v1/rewards/calculate')
      .send({ userId: 'unknown-user', partnerId: 'partner-alpha' });

    expect(res.status).toBe(404);
  });

  it('#6 empty userId in body → 400', async () => {
    const { app } = appAt('2026-05-15T12:00:00.000Z');

    const res = await request(app)
      .post('/api/v1/rewards/calculate')
      .send({ userId: '', partnerId: 'partner-alpha' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
  });
});
