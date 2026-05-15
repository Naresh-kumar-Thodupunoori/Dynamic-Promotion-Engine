import { ConflictError } from '../../../src/api/errors';
import { InMemoryPartnerRepository } from '../../../src/data/in-memory/in-memory-partner.repository';

describe('InMemoryPartnerRepository', () => {
  const samplePartner = {
    partnerId: 'partner-1',
    baseRewardRate: 0.02,
  };

  it('creates and finds a partner', async () => {
    const repo = new InMemoryPartnerRepository();
    await repo.create(samplePartner);

    expect(await repo.findById('partner-1')).toEqual(samplePartner);
  });

  it('throws ConflictError on duplicate create', async () => {
    const repo = new InMemoryPartnerRepository();
    await repo.create(samplePartner);

    await expect(repo.create(samplePartner)).rejects.toThrow(ConflictError);
  });
});
