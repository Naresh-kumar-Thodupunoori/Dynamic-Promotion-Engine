# Phased Implementation Plan

This plan breaks the Dynamic Promotion Engine into **seven phases** (0–6). Each phase is independently verifiable and builds on the previous one without overengineering.

---

## Phase 0 — Project bootstrap

**Goal:** Runnable TypeScript + Express skeleton with tooling.

### Tasks

- [x] Initialize `package.json` (Node 20+ LTS)
- [x] Configure TypeScript (`strict: true`, path aliases optional)
- [x] Add Express, Zod, Jest, `ts-jest`, `supertest`, `tsx`/`ts-node-dev`
- [x] Scripts: `dev`, `build`, `start`, `test`, `test:watch`, `lint` (optional ESLint)
- [x] `.gitignore`, `.env.example` (if needed later)
- [x] Health route: `GET /health` → `{ status: "ok" }`

### Folder structure (target)

```
src/
  app.ts                 # Express app factory (no listen)
  server.ts              # listen()
  config/
    env.ts               # port, defaults
  domain/                # pure business types (Phase 1)
  rules/                 # rule implementations (Phase 3)
  engine/                # orchestration (Phase 2)
  api/                   # HTTP layer (data APIs Phase 1; calculate Phase 4)
  data/                  # in-memory store (Phase 1)
  validation/            # Zod schemas (data Phase 1; calculate Phase 4)
tests/
  unit/
  integration/
docs/
```

### Exit criteria

- `npm run dev` starts server
- `npm test` runs (empty or smoke test passes)
- `npm run build` emits `dist/`

**Estimated effort:** 30–45 min

---

## Phase 1 — Domain models, datastore, seed & data HTTP API

**Goal:** Typed domain layer, in-memory repositories, **programmatic seed** and **HTTP APIs** so users/partners/orders can be created via URLs — not reward calculation or promotional rules yet.

### Domain models

| Type | Fields (minimum) |
|------|------------------|
| `UserContext` | `userId`, `signedUpAt` (ISO), optional profile fields |
| `PartnerContext` | `partnerId`, `baseRewardRate` (number, e.g. `0.02` = 2%) |
| `GiftCardOrder` | `orderId`, `userId`, `createdAt`, `paymentStatus`: `pending` \| `completed` |
| `PromotionBoost` | `ruleId`, `ruleName`, `boostRate`, `reason` |
| `RewardCalculationResult` | `baseRewardRate`, `appliedBoosts[]`, `finalRewardRate`, `evaluatedAt` |

### In-memory store

- `Map` or plain objects keyed by `userId` / `partnerId` / `orderId`
- Repository interfaces: `IUserRepository`, `IPartnerRepository`, `IGiftCardOrderRepository`
- In-memory implementations with create + lookup (update/delete optional)

### Seeding (two paths)

1. **Startup seed** — `src/data/in-memory/seed.ts` loads demo fixtures when the app boots (configurable, e.g. `SEED_ON_STARTUP=true` default in dev).
2. **HTTP seed** — `POST /api/v1/admin/seed` re-runs the same seed function (idempotent: skip or upsert by id — document choice).

Demo fixtures (minimum):

| userId | Scenario |
|--------|----------|
| `user-new-001` | Signed up &lt; 24h ago |
| `user-loyal-001` | Signed up &gt; 24h ago |
| `user-deal-001` | Has pending gift card order |

| partnerId | baseRewardRate |
|-----------|----------------|
| `partner-alpha` | `0.02` |

### Data HTTP API (Zod-validated)

Allow creating and reading entities without editing code. Wire routes under `src/api/` and schemas under `src/validation/`. Reuse a minimal global error handler (Zod → 400, not found → 404).

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/api/v1/users` | Create user (`userId`, `signedUpAt`, optional fields) |
| `GET` | `/api/v1/users/:userId` | Fetch user |
| `POST` | `/api/v1/partners` | Create partner (`partnerId`, `baseRewardRate`) |
| `GET` | `/api/v1/partners/:partnerId` | Fetch partner |
| `POST` | `/api/v1/gift-card-orders` | Create order (`orderId`, `userId`, `createdAt`, `paymentStatus`) |
| `GET` | `/api/v1/gift-card-orders/:orderId` | Fetch order |
| `GET` | `/api/v1/users/:userId/gift-card-orders` | List orders for user (needed for Deal Closer later) |
| `POST` | `/api/v1/admin/seed` | Run startup seed fixtures (dev/demo) |

**Out of scope for Phase 1:** `POST /api/v1/rewards/calculate`, rule engine, concrete `IRewardRule` implementations.

Document request/response shapes in [API.md](./API.md) when implementing.

### Tasks

- [x] Define interfaces/types in `src/domain/`
- [x] Implement repositories in `src/data/in-memory/`
- [x] `seed.ts` + call from `server.ts` on startup (and from admin route)
- [x] Zod schemas for create/get payloads in `src/validation/`
- [x] Routes + thin controllers in `src/api/routes/` and `src/api/controllers/`
- [x] Error handler middleware (validation + 404 + 409)
- [x] Unit tests: repository CRUD/lookup
- [x] Integration tests: `supertest` for POST/GET users, partners, orders, and `POST /admin/seed`

### Exit criteria

- Types compile with no `any`
- Startup seed loads demo data; `POST /admin/seed` reproduces it
- Client can create a user/partner/order via HTTP and read it back
- Duplicate `userId` / `partnerId` / `orderId` on create → **409** (or documented upsert)
- Unknown id on GET → **404**
- Invalid body → **400** with Zod details
- Tests prove repository + HTTP behavior

**Estimated effort:** 90–120 min

---

## Phase 2 — Rule engine core (no concrete rules yet)

**Goal:** Extensible pipeline — **Open/Closed**: new rules plug in without changing the engine.

### Design (Strategy + composite)

```
IRewardRule
  ├── id: string
  ├── name: string
  ├── evaluate(context): RuleEvaluationResult
  └── priority? (optional, for ordering/display only)

RuleEvaluationResult
  ├── applies: boolean
  ├── boostRate: number        // e.g. 0.05 for +5%
  └── reason: string

PromotionEngine
  ├── constructor(rules: IRewardRule[])
  └── calculate(user, partner, deps): RewardCalculationResult
```

### Engine behavior

1. Start with `partner.baseRewardRate`
2. For each registered rule, call `evaluate` with a **RuleContext** (user + partner + clock + repositories)
3. Collect rules where `applies === true`
4. **Final rate = base + sum(boosts)** (document this additive model; see edge cases)
5. Return boosts + reasoning per rule

### Tasks

- [x] `IRewardRule` interface in `src/rules/types.ts`
- [x] `RuleContext` / `RuleDependencies` (inject `clock`, repos)
- [x] `PromotionEngine` in `src/engine/promotion-engine.ts`
- [x] `IClock` abstraction (`system` vs `fixed` for tests)
- [x] Unit tests: mock rules (always apply / never apply / partial)

### Exit criteria

- Engine sums boosts correctly
- Adding a mock rule does not require editing engine internals
- Clock is injectable in tests

**Estimated effort:** 60–90 min

---

## Phase 3 — Implement the three promotional rules

**Goal:** Concrete strategies; each rule is one class/file.

| Rule | ID | Boost | Eligibility |
|------|-----|-------|-------------|
| New User Kickstart | `new-user-kickstart` | +5% (`0.05`) | `now - signedUpAt < 24h` |
| Flash Boost | `flash-boost` | +10% (`0.10`) | Local time 20:00–23:00 inclusive/exclusive — **pick one and document** |
| Deal Closer | `deal-closer` | +3% (`0.03`) | Pending gift card order, no completed payment for that order |

### Tasks

- [ ] `NewUserKickstartRule` in `src/rules/new-user-kickstart.rule.ts`
- [ ] `FlashBoostRule` in `src/rules/flash-boost.rule.ts`
- [ ] `DealCloserRule` in `src/rules/deal-closer.rule.ts`
- [ ] `createDefaultRules(deps)` factory in `src/rules/index.ts`
- [ ] Unit tests per rule with frozen clock and seeded repos

### Edge cases to test

- Signup exactly 24h ago (boundary)
- 19:59 vs 20:00 vs 23:00 vs 23:01 (timezone: use UTC or configurable TZ — **document choice**)
- Multiple pending orders vs one completed
- User with no orders
- All three rules applying at once

### Exit criteria

- Each rule isolated and testable
- Engine integration test: all rules fire together → `base + 0.18`

**Estimated effort:** 90–120 min

---

## Phase 4 — Reward calculate API

**Goal:** Wire the promotion engine to a single calculate endpoint (data APIs and Zod/error handling already exist from Phase 1).

### Endpoint

`POST /api/v1/rewards/calculate`

**Request body:**

```json
{
  "userId": "user-123",
  "partnerId": "partner-abc"
}
```

**Response:** `RewardCalculationResult` (see [API.md](./API.md))

### Tasks

- [ ] Zod schemas for calculate request/response in `src/validation/`
- [ ] Reward controller + route in `src/api/`
- [ ] Load user/partner from repos; 404 if missing
- [ ] Wire engine + `createDefaultRules(deps)` in composition root (`src/app.ts` or `src/container.ts`)
- [ ] Integration tests with `supertest` (use seeded or HTTP-created fixtures from Phase 1)

### Exit criteria

- Happy path returns correct boosts and final rate
- Invalid body → 400 with details
- Unknown user/partner → 404

**Estimated effort:** 60–90 min

---

## Phase 5 — Testing hardening & README

**Goal:** Interview-quality test coverage and runnable documentation.

### Tasks

- [ ] Unit: every rule + engine + pure helpers
- [ ] Integration: API end-to-end with seeded data
- [ ] Edge-case matrix (see [TESTING.md](./TESTING.md))
- [ ] Root `README.md`: setup, API example, architecture summary, how to add a rule
- [ ] Document data APIs + `POST /api/v1/admin/seed` in README (routes from Phase 1)

### Coverage targets (pragmatic)

- Engine + rules: **high** (>90%)
- Express wiring: **medium** (happy + error paths)
- Repos: **medium**

### Exit criteria

- `npm test` green
- README allows reviewer to run in <5 min

**Estimated effort:** 60–90 min

---

## Phase 6 — Extensibility polish (optional, time-boxed)

**Goal:** Small improvements that show senior thinking without scope creep.

Pick **at most 2–3**:

- [ ] **Rule registry** — register rules by id from config array
- [ ] **Max cap** — `finalRewardRate <= base * multiplier` (document if product asks)
- [ ] **Feature flags** — enable/disable rules via env
- [ ] **Structured logging** — rule id, applies, duration
- [ ] **OpenAPI** — single `openapi.yaml` generated from Zod (optional dependency)

### Do NOT add (out of scope)

- Microservices, Redis, Postgres
- Auth/OAuth (unless assignment requires)
- Rate limiting, K8s, CI beyond basic GitHub Actions

### Exit criteria

- Chosen improvements documented in README “Future work”

**Estimated effort:** 30–60 min

---

## Timeline summary

| Phase | Focus | Cumulative |
|-------|--------|------------|
| 0 | Bootstrap | ~45 min |
| 1 | Domain + data + data HTTP API | ~2.5 h |
| 2 | Engine | ~4 h |
| 3 | Rules | ~5.5 h |
| 4 | Calculate API | ~7 h |
| 5 | Tests + README | ~8.5 h |
| 6 | Polish (optional) | ~9.5 h |

*Assumes solo implementation; adjust for pairing/review.*

---

## Definition of done (assignment)

- [ ] All three rules correct with reasoning strings
- [ ] Overlapping rules stack additively (unless you document otherwise)
- [ ] SOLID: rules depend on abstractions (`IClock`, repos)
- [ ] New rule = new class + register in factory — **no engine edit**
- [ ] Express + Zod + Jest + in-memory only
- [ ] Clear docs and tests an interviewer can run quickly

---

## Next step

Proceed to **Phase 1** (domain, repositories, seed, data HTTP API), then follow [ARCHITECTURE.md](./ARCHITECTURE.md) and extend [API.md](./API.md) with the Phase 1 data endpoints before implementing them.
