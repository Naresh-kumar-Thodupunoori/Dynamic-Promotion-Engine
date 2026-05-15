import { PartnerContext } from '../../domain/partner';

export interface IPartnerRepository {
  create(partner: PartnerContext): Promise<PartnerContext>;
  findById(partnerId: string): Promise<PartnerContext | null>;
}
