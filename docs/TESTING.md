# Testing Strategy

## Pyramid

```
        /\
       /  \     Few integration (API + seeded data)
      /____\
     /      \   Some engine + rule integration
    /________\
   /          \  Many unit (each rule, engine with mocks)
  /____________\
```

## Tooling

- **Jest** + **ts-jest**
- **supertest** for HTTP integration tests
- **`FixedClock`** for deterministic time in unit tests

## Unit tests

### `PromotionEngine`

| Case | Setup | Expected |
|------|-------|----------|
| No rules apply | Mock rules return `applies: false` | `final === base`, empty boosts |
| One rule | Single mock +0.05 | `final === base + 0.05` |
| Multiple rules | Three mocks | Sum of boosts |
| Rule order | Same mocks, different registration order | Same final (additive) |

### `NewUserKickstartRule`

| Case | signedUpAt | now | applies |
|------|------------|-----|---------|
| 1 hour ago | now - 1h | now | yes |
| 23h 59m ago | now - 23h59m | now | yes |
| Exactly 24h | now - 24h | now | no (if using `< 24h`) |
| 25h ago | now - 25h | now | no |

### `FlashBoostRule`

| Case | Local hour | applies |
|------|----------|---------|
| 19:59 | 19 | no |
| 20:00 | 20 | yes |
| 22:30 | 22 | yes |
| 23:00 | 23 | no (if end exclusive) |

### `DealCloserRule`

| Case | Orders | applies |
|------|--------|---------|
| No orders | [] | no |
| Pending order | `[{ status: pending }]` | yes |
| Completed only | `[{ status: completed }]` | no |
| Pending + completed | both | yes (pending exists) |

## Integration tests

File: `tests/integration/reward.api.test.ts`

1. Seed in-memory data in `beforeAll`
2. Use `FixedClock` injected in test app factory (export `createApp({ clock })`)
3. Cases:
   - `POST /calculate` → 200, schema matches
   - Unknown user → 404
   - Invalid body → 400
   - Golden scenario: user + time + orders → exact `appliedBoosts` and `finalRewardRate`

## Test doubles

```typescript
// tests/helpers/fixed-clock.ts
export class FixedClock implements IClock {
  constructor(private readonly fixed: Date) {}
  now() { return new Date(this.fixed); }
}

// tests/helpers/mock-rule.ts
export class MockRule implements IRewardRule {
  constructor(
    public id: string,
    public applies: boolean,
    public boostRate: number,
  ) {}
  evaluate(): RuleEvaluationResult {
    return {
      applies: this.applies,
      boostRate: this.boostRate,
      reason: this.applies ? 'mock' : '',
    };
  }
}
```

## Edge-case matrix (checklist)

Implemented in `tests/integration/edge-case-matrix.test.ts`.

| # | Scenario | Expected boosts |
|---|----------|-----------------|
| 1 | New user, flash hour, pending order | all three |
| 2 | Old user, flash hour, no order | flash only |
| 3 | New user, noon, pending order | new user + deal closer |
| 4 | Old user, noon, no order | none |
| 5 | Invalid `userId` | 404 |
| 6 | Empty `userId` in body | 400 |

## What not to test

- Express framework itself
- Zod library internals
- Every permutation of clock × user × order (cover boundaries only)

## CI (optional)

```yaml
# .github/workflows/test.yml
- uses: actions/setup-node@v4
  with:
    node-version: '20'
- run: npm ci
- run: npm test
```

## Interview talking points

- Why `IClock` instead of mocking `Date` globally
- Golden integration test vs many brittle assertions
- Testing `reason` strings — snapshot or substring match
- How you’d test async rule failures (rule throws → 500 vs skip rule)
