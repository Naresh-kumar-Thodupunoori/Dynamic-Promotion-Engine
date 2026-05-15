import { IRewardRule, RuleContext, RuleEvaluationResult } from '../../src/rules/types';

export class MockRule implements IRewardRule {
  constructor(
    readonly id: string,
    readonly name: string,
    private readonly config: {
      applies: boolean;
      boostRate: number;
      reason?: string;
    },
  ) {}

  evaluate(_context: RuleContext): RuleEvaluationResult {
    return {
      applies: this.config.applies,
      boostRate: this.config.boostRate,
      reason:
        this.config.reason ??
        (this.config.applies ? `${this.name} applies` : `${this.name} does not apply`),
    };
  }
}
