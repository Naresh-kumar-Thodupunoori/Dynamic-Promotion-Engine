import { UserContext } from '../../domain/user';

export interface IUserRepository {
  create(user: UserContext): Promise<UserContext>;
  findById(userId: string): Promise<UserContext | null>;
}
