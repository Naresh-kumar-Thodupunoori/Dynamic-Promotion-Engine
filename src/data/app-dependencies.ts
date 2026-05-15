import { IGiftCardOrderRepository } from './interfaces/gift-card-order-repository';
import { IPartnerRepository } from './interfaces/partner-repository';
import { IUserRepository } from './interfaces/user-repository';
import { InMemoryGiftCardOrderRepository } from './in-memory/in-memory-gift-card-order.repository';
import { InMemoryPartnerRepository } from './in-memory/in-memory-partner.repository';
import { InMemoryUserRepository } from './in-memory/in-memory-user.repository';

export interface AppDependencies {
  users: IUserRepository;
  partners: IPartnerRepository;
  giftCardOrders: IGiftCardOrderRepository;
}

export function createRepositories(): AppDependencies {
  return {
    users: new InMemoryUserRepository(),
    partners: new InMemoryPartnerRepository(),
    giftCardOrders: new InMemoryGiftCardOrderRepository(),
  };
}
