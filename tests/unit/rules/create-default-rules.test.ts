import { createDefaultRules } from '../../../src/rules/create-default-rules';

describe('createDefaultRules', () => {
  it('registers all three promotional rules', () => {
    const rules = createDefaultRules();
    expect(rules.map((r) => r.id).sort()).toEqual([
      'deal-closer',
      'flash-boost',
      'new-user-kickstart',
    ]);
  });
});
