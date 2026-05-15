import { AppDependencies } from '../app-dependencies';

export interface SeedResult {
  usersCreated: number;
  partnersCreated: number;
  ordersCreated: number;
}

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

export async function seedDatabase(
  deps: AppDependencies,
  now: Date = new Date(),
): Promise<SeedResult> {
  let usersCreated = 0;
  let partnersCreated = 0;
  let ordersCreated = 0;

  const users = [
    {
      userId: 'user-new-001',
      signedUpAt: new Date(now.getTime() - 2 * MS_PER_HOUR).toISOString(),
      displayName: 'New User',
    },
    {
      userId: 'user-loyal-001',
      signedUpAt: new Date(now.getTime() - 30 * MS_PER_DAY).toISOString(),
      displayName: 'Loyal User',
    },
    {
      userId: 'user-deal-001',
      signedUpAt: new Date(now.getTime() - 7 * MS_PER_DAY).toISOString(),
      displayName: 'Deal User',
    },
    {
      userId: 'user-repeat-buyer-001',
      signedUpAt: new Date(now.getTime() - 4 * MS_PER_HOUR).toISOString(),
      displayName: 'Repeat Buyer',
    },
  ];

  for (const user of users) {
    if (await deps.users.findById(user.userId)) {
      continue;
    }
    await deps.users.create(user);
    usersCreated += 1;
  }

  const partner = {
    partnerId: 'partner-alpha',
    baseRewardRate: 0.02,
  };

  if (!(await deps.partners.findById(partner.partnerId))) {
    await deps.partners.create(partner);
    partnersCreated += 1;
  }

  const orders = [
    {
      orderId: 'order-pending-001',
      userId: 'user-deal-001',
      createdAt: new Date(now.getTime() - MS_PER_HOUR).toISOString(),
      paymentStatus: 'pending' as const,
    },
    {
      orderId: 'order-completed-repeat-001',
      userId: 'user-repeat-buyer-001',
      createdAt: new Date(now.getTime() - 3 * MS_PER_HOUR).toISOString(),
      paymentStatus: 'completed' as const,
    },
    {
      orderId: 'order-pending-repeat-002',
      userId: 'user-repeat-buyer-001',
      createdAt: new Date(now.getTime() - 30 * 60 * 1000).toISOString(),
      paymentStatus: 'pending' as const,
    },
  ];

  for (const order of orders) {
    if (await deps.giftCardOrders.findById(order.orderId)) {
      continue;
    }
    await deps.giftCardOrders.create(order);
    ordersCreated += 1;
  }

  return { usersCreated, partnersCreated, ordersCreated };
}
