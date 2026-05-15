import { createRepositories } from '../../src/data/app-dependencies';
import { PartnerContext } from '../../src/domain/partner';
import { UserContext } from '../../src/domain/user';
import { IClock } from '../../src/engine/clock';
import { RuleContext } from '../../src/rules/types';

export function buildTestRuleContext(
  user: UserContext,
  partner: PartnerContext,
  clock: IClock,
  repos = createRepositories(),
): RuleContext {
  return {
    user,
    partner,
    clock,
    giftCardOrders: repos.giftCardOrders,
  };
}
