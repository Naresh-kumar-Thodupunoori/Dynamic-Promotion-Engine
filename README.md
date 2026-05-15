# Dynamic Promotion Engine

Backend service that calculates a **final reward rate** by applying overlapping promotional rules on top of a partner base rate. Built with Node.js, TypeScript, Express, Zod, and Jest.

## Quick start (< 5 minutes)

**Prerequisites:** Node.js 20+

```bash
npm install
npm run dev
```

Server: `http://localhost:3000`

```bash
# Health
curl http://localhost:3000/health

# Load demo data (also runs on startup by default)
curl -X POST http://localhost:3000/api/v1/admin/seed

# Calculate rewards
curl -s -X POST http://localhost:3000/api/v1/rewards/calculate \
  -H "Content-Type: application/json" \
  -d '{"userId":"user-repeat-buyer-001","partnerId":"partner-alpha"}'
```

```bash
npm test
npm run build
```

Copy `.env.example` to `.env` if you want to customize `PORT` or `SEED_ON_STARTUP`.

## How rewards are calculated

```
finalRewardRate = baseRewardRate + Σ(applied boostRate)
```

| Rule | ID | Boost | When it applies |
|------|-----|-------|-----------------|
| New User Kickstart | `new-user-kickstart` | +5% | Signup &lt; 24 hours ago |
| Flash Boost | `flash-boost` | +10% | **20:00–23:00 UTC** (23:00 exclusive) |
| Deal Closer | `deal-closer` | +3% | Any **pending** gift card order |

Skipped rules are omitted from `appliedBoosts`. Each applied rule includes a human-readable `reason`.

**Example:** base `0.02` + kickstart `0.05` + deal closer `0.03` = **`0.10`** (10%). Flash Boost only appears if the request is evaluated during the UTC flash window.

## API overview

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| POST | `/api/v1/admin/seed` | Load idempotent demo fixtures |
| POST | `/api/v1/users` | Create user |
| GET | `/api/v1/users/:userId` | Get user |
| POST | `/api/v1/partners` | Create partner |
| GET | `/api/v1/partners/:partnerId` | Get partner |
| POST | `/api/v1/gift-card-orders` | Create order |
| GET | `/api/v1/gift-card-orders/:orderId` | Get order |
| GET | `/api/v1/users/:userId/gift-card-orders` | List user orders |
| POST | `/api/v1/rewards/calculate` | **Calculate final reward rate** |

Full request/response details: [docs/API.md](docs/API.md)

### Seeded users (after `POST /admin/seed`)

| userId | Scenario |
|--------|----------|
| `user-new-001` | Signed up ~2h ago |
| `user-loyal-001` | Signed up ~30 days ago |
| `user-deal-001` | Pending gift card order |
| `user-repeat-buyer-001` | Signed up ~4h ago; 1 completed + 1 pending order |

Partner: `partner-alpha` (`baseRewardRate: 0.02`)

### Postman

1. `POST` `http://localhost:3000/api/v1/admin/seed`
2. `POST` `http://localhost:3000/api/v1/rewards/calculate` with JSON body:

```json
{
  "userId": "user-repeat-buyer-001",
  "partnerId": "partner-alpha"
}
```

Use **POST**, not GET. Set `Content-Type: application/json`.

## Architecture

```
HTTP (Express) → Controllers → PromotionEngine → IRewardRule strategies
                              ↘ In-memory repositories
```

- **Strategy pattern:** one class per rule; engine only aggregates.
- **Open/Closed:** add a rule by creating a class and registering it in `createDefaultRules()` — no engine changes.
- **IClock:** injectable time for testable Flash Boost and signup windows.

Deeper design notes: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)  
Phased build plan: [docs/PHASED_PLAN.md](docs/PHASED_PLAN.md)

## Project structure

```
src/
  api/           # Routes, controllers, error handling
  config/        # Environment helpers
  data/          # Repository interfaces + in-memory impl + seed
  domain/        # Core types
  engine/        # PromotionEngine, IClock
  rules/         # Rule strategies + createDefaultRules()
  validation/    # Zod schemas
tests/
  unit/          # Rules, engine, repositories
  integration/   # HTTP API + edge-case matrix
docs/            # API, architecture, testing guides
```

## Adding a new rule

1. Create `src/rules/my-rule.rule.ts`:

```typescript
import { IRewardRule, RuleContext, RuleEvaluationResult } from './types';

export class MyRule implements IRewardRule {
  readonly id = 'my-rule';
  readonly name = 'My Rule';

  evaluate(context: RuleContext): RuleEvaluationResult {
    const applies = /* your logic */;
    return {
      applies,
      boostRate: 0.02,
      reason: applies ? 'My Rule applies (+2%).' : 'My Rule does not apply.',
    };
  }
}
```

2. Register in `src/rules/create-default-rules.ts`.
3. Add unit tests under `tests/unit/rules/`.

## Testing

```bash
npm test                    # all tests
npm run test:coverage       # coverage report
npm test -- tests/unit/rules
npm test -- tests/integration/edge-case-matrix.test.ts
```

Edge-case matrix (see [docs/TESTING.md](docs/TESTING.md)):

| # | Scenario | Expected rules |
|---|----------|----------------|
| 1 | New user, flash hour, pending order | all three |
| 2 | Old user, flash hour, no order | flash only |
| 3 | New user, noon, pending order | kickstart + deal closer |
| 4 | Old user, noon, no order | none |

Integration tests use `FixedClock` for deterministic times; the running server uses real UTC time.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Compile to `dist/` |
| `npm start` | Run compiled server |
| `npm test` | Run Jest |
| `npm run test:watch` | Jest watch mode |
| `npm run test:coverage` | Jest with coverage |

## Design tradeoffs

- **Additive stacking** — simple and explicit; production might add caps or mutual exclusivity.
- **UTC for Flash Boost** — deterministic; could move to partner/user timezone later.
- **In-memory store** — assignment scope; repository interfaces allow swapping to a DB.
- **Any pending order** triggers Deal Closer; completed orders do not block a new pending order.

## Future work

- Rule registry / feature flags via environment
- Max reward rate cap
- Structured logging per rule evaluation
- OpenAPI spec from Zod schemas
- Persist calculation audit trail

## License

ISC
