import { AppDependencies, createRepositories } from './data/app-dependencies';
import { IClock, SystemClock } from './engine/clock';
import { PromotionEngine } from './engine/promotion-engine';
import { createDefaultRules } from './rules/create-default-rules';

export interface AppConfig {
  deps: AppDependencies;
  clock: IClock;
  engine: PromotionEngine;
}

export function createAppConfig(
  deps?: AppDependencies,
  options?: {
    clock?: IClock;
    engine?: PromotionEngine;
  },
): AppConfig {
  const resolvedDeps = deps ?? createRepositories();

  return {
    deps: resolvedDeps,
    clock: options?.clock ?? new SystemClock(),
    engine: options?.engine ?? new PromotionEngine(createDefaultRules()),
  };
}
