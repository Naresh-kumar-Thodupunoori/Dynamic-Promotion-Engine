import request from 'supertest';
import { createApp } from '../../src/app';
import { createAppConfig } from '../../src/app-config';
import { createRepositories } from '../../src/data/app-dependencies';
import { seedDatabase } from '../../src/data/in-memory/seed';
import { FixedClock } from '../../src/engine/clock';
import { toIsoStringInLocal } from '../../src/engine/local-time';
import { CalculateRewardResponseSchema } from '../../src/validation/reward-calculate.schema';

describe('POST /api/v1/rewards/calculate', () => {
  const fixedNow = new Date(2026, 4, 15, 21, 0, 0); // 21:00 local (flash window)
  const evaluatedAt = toIsoStringInLocal(fixedNow);

  function createTestApp() {
    const deps = createRepositories();
    return createApp(
      createAppConfig(deps, {
        clock: new FixedClock(fixedNow),
      }),
    );
  }

  describe('happy path', () => {
    it('returns all boosts for eligible seeded user-deal-001 at flash hour', async () => {
      const deps = createRepositories();
      await seedDatabase(deps, fixedNow);
      const app = createApp(
        createAppConfig(deps, { clock: new FixedClock(fixedNow) }),
      );

      const response = await request(app)
        .post('/api/v1/rewards/calculate')
        .send({
          userId: 'user-deal-001',
          partnerId: 'partner-alpha',
        });

      expect(response.status).toBe(200);
      const body = CalculateRewardResponseSchema.parse(response.body);
      expect(body.baseRewardRate).toBe(0.02);
      expect(body.appliedBoosts).toHaveLength(2);
      expect(body.appliedBoosts.map((b) => b.ruleId).sort()).toEqual([
        'deal-closer',
        'flash-boost',
      ]);
      expect(body.finalRewardRate).toBeCloseTo(0.15);
      expect(body.evaluatedAt).toBe(evaluatedAt);
    });

    it('returns all three boosts for fully eligible user', async () => {
      const signedUpAt = new Date(fixedNow.getTime() - 2 * 60 * 60 * 1000).toISOString();
      const app = createTestApp();

      await request(app)
        .post('/api/v1/users')
        .send({ userId: 'user-full-eligible', signedUpAt });

      await request(app)
        .post('/api/v1/partners')
        .send({ partnerId: 'partner-test', baseRewardRate: 0.02 });

      await request(app)
        .post('/api/v1/gift-card-orders')
        .send({
          orderId: 'order-eligible',
          userId: 'user-full-eligible',
          createdAt: signedUpAt,
          paymentStatus: 'pending',
        });

      const response = await request(app)
        .post('/api/v1/rewards/calculate')
        .send({
          userId: 'user-full-eligible',
          partnerId: 'partner-test',
        });

      expect(response.status).toBe(200);
      const body = CalculateRewardResponseSchema.parse(response.body);
      expect(body.appliedBoosts).toHaveLength(3);
      expect(body.finalRewardRate).toBeCloseTo(0.2);
    });

    it('applies deal-closer for repeat buyer with completed order and new pending order', async () => {
      const deps = createRepositories();
      await seedDatabase(deps, fixedNow);
      const app = createApp(
        createAppConfig(deps, { clock: new FixedClock(fixedNow) }),
      );

      const ordersRes = await request(app).get(
        '/api/v1/users/user-repeat-buyer-001/gift-card-orders',
      );
      expect(ordersRes.body.orders).toHaveLength(2);
      expect(
        ordersRes.body.orders.some(
          (o: { paymentStatus: string }) => o.paymentStatus === 'completed',
        ),
      ).toBe(true);
      expect(
        ordersRes.body.orders.some(
          (o: { paymentStatus: string }) => o.paymentStatus === 'pending',
        ),
      ).toBe(true);

      const response = await request(app)
        .post('/api/v1/rewards/calculate')
        .send({
          userId: 'user-repeat-buyer-001',
          partnerId: 'partner-alpha',
        });

      expect(response.status).toBe(200);
      const body = CalculateRewardResponseSchema.parse(response.body);
      expect(body.appliedBoosts.map((b) => b.ruleId).sort()).toEqual([
        'deal-closer',
        'flash-boost',
        'new-user-kickstart',
      ]);
      expect(body.appliedBoosts.find((b) => b.ruleId === 'deal-closer')?.reason).toContain(
        'order-pending-repeat-002',
      );
      expect(body.finalRewardRate).toBeCloseTo(0.2);
    });

    it('does not apply deal-closer when only completed orders exist (4h signup)', async () => {
      const signedUpAt = new Date(fixedNow.getTime() - 4 * 60 * 60 * 1000).toISOString();
      const app = createTestApp();

      await request(app)
        .post('/api/v1/users')
        .send({ userId: 'user-completed-only', signedUpAt });

      await request(app)
        .post('/api/v1/partners')
        .send({ partnerId: 'partner-test-2', baseRewardRate: 0.02 });

      await request(app)
        .post('/api/v1/gift-card-orders')
        .send({
          orderId: 'order-first-completed',
          userId: 'user-completed-only',
          createdAt: signedUpAt,
          paymentStatus: 'completed',
        });

      const response = await request(app)
        .post('/api/v1/rewards/calculate')
        .send({
          userId: 'user-completed-only',
          partnerId: 'partner-test-2',
        });

      expect(response.status).toBe(200);
      const body = CalculateRewardResponseSchema.parse(response.body);
      expect(body.appliedBoosts.map((b) => b.ruleId).sort()).toEqual([
        'flash-boost',
        'new-user-kickstart',
      ]);
      expect(body.appliedBoosts.some((b) => b.ruleId === 'deal-closer')).toBe(false);
      expect(body.finalRewardRate).toBeCloseTo(0.17);
    });

    it('returns no boosts for loyal user outside flash window', async () => {
      const deps = createRepositories();
      await seedDatabase(deps, new Date(2026, 4, 15, 14, 0, 0));
      const app = createApp(
        createAppConfig(deps, {
          clock: new FixedClock(new Date(2026, 4, 15, 14, 0, 0)),
        }),
      );

      const response = await request(app)
        .post('/api/v1/rewards/calculate')
        .send({
          userId: 'user-loyal-001',
          partnerId: 'partner-alpha',
        });

      expect(response.status).toBe(200);
      expect(response.body.appliedBoosts).toEqual([]);
      expect(response.body.finalRewardRate).toBe(0.02);
    });
  });

  describe('errors', () => {
    it('returns 400 for invalid body', async () => {
      const app = createTestApp();

      const response = await request(app)
        .post('/api/v1/rewards/calculate')
        .send({ userId: '', partnerId: 'partner-alpha' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation failed');
      expect(response.body.details).toBeDefined();
    });

    it('returns 404 for unknown user', async () => {
      const app = createTestApp();
      await request(app)
        .post('/api/v1/partners')
        .send({ partnerId: 'partner-orphan', baseRewardRate: 0.02 });

      const response = await request(app)
        .post('/api/v1/rewards/calculate')
        .send({
          userId: 'missing-user',
          partnerId: 'partner-orphan',
        });

      expect(response.status).toBe(404);
      expect(response.body.error).toContain('User not found');
    });

    it('returns 404 for unknown partner', async () => {
      const app = createTestApp();
      await request(app)
        .post('/api/v1/users')
        .send({
          userId: 'user-orphan',
          signedUpAt: fixedNow.toISOString(),
        });

      const response = await request(app)
        .post('/api/v1/rewards/calculate')
        .send({
          userId: 'user-orphan',
          partnerId: 'missing-partner',
        });

      expect(response.status).toBe(404);
      expect(response.body.error).toContain('Partner not found');
    });
  });
});
