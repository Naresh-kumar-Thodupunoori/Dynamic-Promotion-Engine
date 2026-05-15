import { ConflictError } from '../../api/errors';
import { PartnerContext } from '../../domain/partner';
import { IPartnerRepository } from '../interfaces/partner-repository';

export class InMemoryPartnerRepository implements IPartnerRepository {
  private readonly store = new Map<string, PartnerContext>();

  async create(partner: PartnerContext): Promise<PartnerContext> {
    if (this.store.has(partner.partnerId)) {
      throw new ConflictError(`Partner already exists: ${partner.partnerId}`);
    }
    this.store.set(partner.partnerId, partner);
    return partner;
  }

  async findById(partnerId: string): Promise<PartnerContext | null> {
    return this.store.get(partnerId) ?? null;
  }
}
