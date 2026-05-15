# Architecture

## High-level flow

```mermaid
sequenceDiagram
    participant Client
    participant API as Express API
    participant Val as Zod Validation
    participant Eng as PromotionEngine
    participant R1 as Rule Strategies
    participant Data as In-Memory Repos

    Client->>API: POST /rewards/calculate
    API->>Val: parse body
    Val-->>API: userId, partnerId
    API->>Data: load User + Partner
    Data-->>API: contexts
    API->>Eng: calculate(user, partner, deps)
    loop each IRewardRule
        Eng->>R1: evaluate(ruleContext)
        R1->>Data: optional reads (orders)
        R1-->>Eng: applies, boost, reason
    end
    Eng-->>API: RewardCalculationResult
    API-->>Client: JSON response
```

## SOLID mapping

| Principle | How we apply it |
|-----------|-----------------|
| **S** — Single Responsibility | Rules evaluate eligibility only; engine aggregates; API handles HTTP; repos handle storage |
| **O** — Open/Closed | New `IRewardRule` class + register in factory; `PromotionEngine` unchanged |
| **L** — Liskov Substitution | Any `IRewardRule` implementation interchangeable in the engine |
| **I** — Interface Segregation | Small interfaces: `IRewardRule`, `IClock`, `IUserRepository` — not one god interface |
| **D** — Dependency Inversion | Engine and rules depend on `IClock` / repos, not concrete `Date` or global maps |

## Folder structure (final)

```
src/
  server.ts
  app.ts
  config/
    env.ts
  domain/
    user.ts
    partner.ts
    gift-card-order.ts
    reward-result.ts
  data/
    interfaces/
      user-repository.ts
      gift-card-order-repository.ts
      partner-repository.ts
    in-memory/
      in-memory-user.repository.ts
      in-memory-gift-card-order.repository.ts
      in-memory-partner.repository.ts
      seed.ts
  rules/
    types.ts
    rule-context.ts
    new-user-kickstart.rule.ts
    flash-boost.rule.ts
    deal-closer.rule.ts
    index.ts                    # createDefaultRules()
  engine/
    promotion-engine.ts
    clock.ts                      # IClock + implementations
  validation/
    reward-calculate.schema.ts
  api/
    routes/
      reward.routes.ts
      health.routes.ts
    controllers/
      reward.controller.ts
    middleware/
      error-handler.ts
tests/
  unit/
    rules/
    engine/
  integration/
    reward.api.test.ts
docs/
```

## Core interfaces

### `IRewardRule`

```typescript
export interface RuleEvaluationResult {
  applies: boolean;
  boostRate: number;   // additive delta, e.g. 0.05
  reason: string;
}

export interface IRewardRule {
  readonly id: string;
  readonly name: string;
  evaluate(context: RuleContext): RuleEvaluationResult | Promise<RuleEvaluationResult>;
}
```

### `RuleContext`

Bundled inputs so rules stay pure and testable:

```typescript
export interface RuleContext {
  user: UserContext;
  partner: PartnerContext;
  clock: IClock;
  giftCardOrders: IGiftCardOrderRepository;
}
```

### `PromotionEngine`

```typescript
export class PromotionEngine {
  constructor(private readonly rules: readonly IRewardRule[]) {}

  async calculate(
    user: UserContext,
    partner: PartnerContext,
    deps: RuleDependencies
  ): Promise<RewardCalculationResult> {
    const context = buildRuleContext(user, partner, deps);
    const appliedBoosts: PromotionBoost[] = [];

    for (const rule of this.rules) {
      const result = await rule.evaluate(context);
      if (result.applies) {
        appliedBoosts.push({
          ruleId: rule.id,
          ruleName: rule.name,
          boostRate: result.boostRate,
          reason: result.reason,
        });
      }
    }

    const totalBoost = appliedBoosts.reduce((s, b) => s + b.boostRate, 0);
    const finalRewardRate = partner.baseRewardRate + totalBoost;

    return {
      baseRewardRate: partner.baseRewardRate,
      appliedBoosts,
      finalRewardRate,
      evaluatedAt: deps.clock.now().toISOString(),
    };
  }
}
```

## Rule implementations (eligibility logic)

### New User Kickstart

- `signedUpAt` from user context
- `clock.now() - signedUpAt < 24 * 60 * 60 * 1000`
- Reason example: *"Account created 3 hours ago; New User Kickstart (+5%) applies."*

### Flash Boost

- Extract hour from `clock.now()` in the **server’s local timezone** (`Date#getHours()`, IANA name via `Intl`)
- Window: `[20:00, 23:00)` — 8 PM inclusive, 11 PM exclusive (avoids double-counting at midnight)
- Reason includes current hour

### Deal Closer

- Query repo: orders for `userId` where `paymentStatus === 'pending'`
- If at least one exists → apply (clarify: any pending vs most recent — **any pending** is simpler)
- Reason references `orderId`

## Composition root

Wire dependencies once in `app.ts`:

```typescript
const clock = new SystemClock();
const userRepo = new InMemoryUserRepository(seedUsers);
const partnerRepo = new InMemoryPartnerRepository(seedPartners);
const orderRepo = new InMemoryGiftCardOrderRepository(seedOrders);
const rules = createDefaultRules();
const engine = new PromotionEngine(rules);
```

Pass into controller. **No service locator / DI framework** — constructor injection is enough.

## Additive boost model (explicit product decision)

**Default:** `finalRewardRate = baseRewardRate + Σ(boostRate)`

| base | boosts | final |
|------|--------|-------|
| 2% (0.02) | +5% +10% +3% | 20% (0.20) |

**Tradeoff:** Simple and interview-friendly. Real products might use multiplicative stacking or caps — mention in README “Future: cap at X%”.

## Design decisions & tradeoffs

| Decision | Why | Alternative |
|----------|-----|-------------|
| Strategy per rule | OCP, one file per rule | Giant switch — avoid |
| Sync `evaluate` unless I/O | Simpler; async only if repos async | All async for uniformity |
| In-memory repos | Assignment constraint | Same interfaces → swap for DB later |
| `IClock` | Test time windows without `jest.useFakeTimers` globally | Pass `evaluatedAt` in request — couples API to tests |
| System local time for Flash Boost | Matches host `TZ` / OS settings | Per-partner `timezone` in `PartnerContext` — more realistic for global partners |

## Interviewer discussion points

1. **Stacking vs best-of vs cap** — why additive; when product would change
2. **Timezone** — user vs partner vs server local vs explicit `TZ` env
3. **Idempotency** — calculate is read-only; safe to retry
4. **Rule ordering** — display order vs math (additive: order irrelevant)
5. **Async rules** — external promo service; engine already supports `await`
6. **Feature flags** — disable rule without deploy via registry config
7. **Audit trail** — persist `RewardCalculationResult` for compliance

## Future scalability (not in scope)

- Persist rules in DB with effective dates
- Rule priority and mutual exclusivity groups
- Event-driven recalculation on order payment webhooks
- Cache partner base rates
- GraphQL/BFF in front of same engine module

## Bug-prone areas

| Area | Risk | Mitigation |
|------|------|------------|
| 24h boundary | Off-by-one ms | Use `<` not `<=`; test exact boundary |
| Timezone | Flash rule wrong if `TZ` misconfigured | Document server local time; or `partner.timezone` |
| Pending vs failed payment | Wrong boost | Enum `paymentStatus`; test `failed` |
| Rate units | 5 vs 0.05 | Consistent decimals in domain; validate `0 <= rate <= 1` in Zod |
| Floating point | `0.1 + 0.2` | Round display to 4 decimals; or use integer basis points internally |

## Extensibility: adding a rule

1. Create `src/rules/my-new.rule.ts` implementing `IRewardRule`
2. Add unit tests under `tests/unit/rules/`
3. Register in `createDefaultRules()` in `src/rules/index.ts`
4. **Do not** modify `PromotionEngine`

Example skeleton:

```typescript
export class WeekendBonusRule implements IRewardRule {
  readonly id = 'weekend-bonus';
  readonly name = 'Weekend Bonus';

  evaluate({ clock }: RuleContext): RuleEvaluationResult {
    const day = clock.now().getUTCDay();
    const isWeekend = day === 0 || day === 6;
    return {
      applies: isWeekend,
      boostRate: 0.02,
      reason: isWeekend
        ? 'Weekend Bonus (+2%) applies.'
        : 'Weekend Bonus does not apply on weekdays.',
    };
  }
}
```
