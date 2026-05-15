import { ConflictError } from '../../../src/api/errors';
import { InMemoryUserRepository } from '../../../src/data/in-memory/in-memory-user.repository';

describe('InMemoryUserRepository', () => {
  const sampleUser = {
    userId: 'user-1',
    signedUpAt: '2026-05-15T10:00:00.000Z',
  };

  it('creates and finds a user', async () => {
    const repo = new InMemoryUserRepository();
    await repo.create(sampleUser);

    const found = await repo.findById('user-1');
    expect(found).toEqual(sampleUser);
  });

  it('returns null for unknown user', async () => {
    const repo = new InMemoryUserRepository();
    expect(await repo.findById('missing')).toBeNull();
  });

  it('throws ConflictError on duplicate create', async () => {
    const repo = new InMemoryUserRepository();
    await repo.create(sampleUser);

    await expect(repo.create(sampleUser)).rejects.toThrow(ConflictError);
  });
});
