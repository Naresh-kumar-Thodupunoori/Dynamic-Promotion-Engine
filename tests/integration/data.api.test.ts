import request from 'supertest';
import { createApp } from '../../src/app';
import { createAppConfig } from '../../src/app-config';
import { createRepositories } from '../../src/data/app-dependencies';

describe('Data API', () => {
  const deps = createRepositories();
  const app = createApp(createAppConfig(deps));

  const signedUpAt = '2026-05-15T10:00:00.000Z';
  const createdAt = '2026-05-15T11:00:00.000Z';

  describe('users', () => {
    it('POST creates user and GET returns it', async () => {
      const createRes = await request(app)
        .post('/api/v1/users')
        .send({
          userId: 'user-api-001',
          signedUpAt,
          displayName: 'API User',
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.userId).toBe('user-api-001');

      const getRes = await request(app).get('/api/v1/users/user-api-001');
      expect(getRes.status).toBe(200);
      expect(getRes.body.displayName).toBe('API User');
    });

    it('returns 409 on duplicate user', async () => {
      const body = { userId: 'user-dup', signedUpAt };
      await request(app).post('/api/v1/users').send(body);
      const res = await request(app).post('/api/v1/users').send(body);
      expect(res.status).toBe(409);
    });

    it('returns 404 for unknown user', async () => {
      const res = await request(app).get('/api/v1/users/unknown');
      expect(res.status).toBe(404);
    });

    it('returns 400 for invalid body', async () => {
      const res = await request(app)
        .post('/api/v1/users')
        .send({ userId: '', signedUpAt: 'not-a-date' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed');
    });
  });

  describe('partners', () => {
    it('POST creates partner and GET returns it', async () => {
      const createRes = await request(app)
        .post('/api/v1/partners')
        .send({ partnerId: 'partner-api', baseRewardRate: 0.03 });

      expect(createRes.status).toBe(201);

      const getRes = await request(app).get('/api/v1/partners/partner-api');
      expect(getRes.status).toBe(200);
      expect(getRes.body.baseRewardRate).toBe(0.03);
    });

    it('returns 404 for unknown partner', async () => {
      const res = await request(app).get('/api/v1/partners/unknown-partner');
      expect(res.status).toBe(404);
      expect(res.body.error).toContain('Partner not found');
    });

    it('returns 409 on duplicate partner', async () => {
      const body = { partnerId: 'partner-dup', baseRewardRate: 0.02 };
      await request(app).post('/api/v1/partners').send(body);
      const res = await request(app).post('/api/v1/partners').send(body);
      expect(res.status).toBe(409);
    });
  });

  describe('gift-card-orders', () => {
    beforeAll(async () => {
      await request(app)
        .post('/api/v1/users')
        .send({ userId: 'user-order-owner', signedUpAt });
    });

    it('POST creates order and GET returns it', async () => {
      const createRes = await request(app)
        .post('/api/v1/gift-card-orders')
        .send({
          orderId: 'order-api-001',
          userId: 'user-order-owner',
          createdAt,
          paymentStatus: 'pending',
        });

      expect(createRes.status).toBe(201);

      const getRes = await request(app).get('/api/v1/gift-card-orders/order-api-001');
      expect(getRes.status).toBe(200);
      expect(getRes.body.paymentStatus).toBe('pending');
    });

    it('lists orders for user', async () => {
      const res = await request(app).get(
        '/api/v1/users/user-order-owner/gift-card-orders',
      );
      expect(res.status).toBe(200);
      expect(res.body.orders.length).toBeGreaterThanOrEqual(1);
    });

    it('returns 404 when user does not exist', async () => {
      const res = await request(app)
        .post('/api/v1/gift-card-orders')
        .send({
          orderId: 'order-orphan',
          userId: 'no-such-user',
          createdAt,
          paymentStatus: 'pending',
        });
      expect(res.status).toBe(404);
    });

    it('returns 404 for unknown order', async () => {
      const res = await request(app).get('/api/v1/gift-card-orders/unknown-order');
      expect(res.status).toBe(404);
      expect(res.body.error).toContain('Gift card order not found');
    });

    it('returns 404 when listing orders for unknown user', async () => {
      const res = await request(app).get('/api/v1/users/unknown-user/gift-card-orders');
      expect(res.status).toBe(404);
      expect(res.body.error).toContain('User not found');
    });

    it('returns 409 on duplicate order', async () => {
      const body = {
        orderId: 'order-dup',
        userId: 'user-order-owner',
        createdAt,
        paymentStatus: 'pending' as const,
      };
      await request(app).post('/api/v1/gift-card-orders').send(body);
      const res = await request(app).post('/api/v1/gift-card-orders').send(body);
      expect(res.status).toBe(409);
      expect(res.body.error).toContain('order-dup');
    });
  });

  describe('admin seed', () => {
    it('POST /admin/seed loads demo fixtures', async () => {
      const seedDeps = createRepositories();
      const seedApp = createApp(createAppConfig(seedDeps));

      const res = await request(seedApp).post('/api/v1/admin/seed');
      expect(res.status).toBe(200);
      expect(res.body.usersCreated).toBe(4);
      expect(res.body.ordersCreated).toBe(3);

      const userRes = await request(seedApp).get('/api/v1/users/user-new-001');
      expect(userRes.status).toBe(200);

      const partnerRes = await request(seedApp).get('/api/v1/partners/partner-alpha');
      expect(partnerRes.status).toBe(200);

      const ordersRes = await request(seedApp).get(
        '/api/v1/users/user-deal-001/gift-card-orders',
      );
      expect(ordersRes.body.orders).toHaveLength(1);
      expect(ordersRes.body.orders[0].paymentStatus).toBe('pending');
    });
  });
});
