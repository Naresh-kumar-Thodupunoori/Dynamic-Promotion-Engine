import { ConflictError } from '../../api/errors';
import { UserContext } from '../../domain/user';
import { IUserRepository } from '../interfaces/user-repository';

export class InMemoryUserRepository implements IUserRepository {
  private readonly store = new Map<string, UserContext>();

  async create(user: UserContext): Promise<UserContext> {
    if (this.store.has(user.userId)) {
      throw new ConflictError(`User already exists: ${user.userId}`);
    }
    this.store.set(user.userId, user);
    return user;
  }

  async findById(userId: string): Promise<UserContext | null> {
    return this.store.get(userId) ?? null;
  }
}
