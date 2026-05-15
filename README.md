# Dynamic Promotion Engine

Backend API that calculates a **final reward rate** by applying overlapping promotional rules on a partner base rate. Built with **Node.js, TypeScript, Express, Zod, and Jest** — no UI.

---

## How to run the API

### Prerequisites

- **Node.js 20+** (`node -v` to check)
- **npm** (comes with Node)

### 1. Install dependencies

```bash
cd "Dynamic Promotion Engine"
npm install
```

### 2. Environment (optional)

```bash
cp .env.example .env
```

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Server port |
| `SEED_ON_STARTUP` | `true` (except in tests) | Load demo users/partners/orders on boot |
| `TZ` | *(OS default)* | Optional. Sets the server’s local timezone for Flash Boost and `evaluatedAt` (e.g. `Asia/Kolkata`, `America/New_York`) |

### 3. Start the server

**Development** (hot reload):

```bash
npm run dev
```

**Production build:**

```bash
npm run build
npm start
```

Server base URL: **`http://localhost:3000`**

### 4. Verify it is running

```bash
curl http://localhost:3000/health
```

Expected: `{"status":"ok"}`

### 5. Load demo data (if not auto-seeded on startup)

```bash
curl -X POST http://localhost:3000/api/v1/admin/seed
```

### 6. Calculate rewards (main endpoint)

> **Important:** This route is **`POST` only**. Opening the URL in a browser sends `GET` and returns `Cannot GET /api/v1/rewards/calculate`.

```bash
curl -s -X POST http://localhost:3000/api/v1/rewards/calculate \
  -H "Content-Type: application/json" \
  -d '{"userId":"user-repeat-buyer-001","partnerId":"partner-alpha"}'
```

---

## How to test

### Automated tests (recommended)

```bash
# All tests (71)
npm test

# Coverage report (100% on src/)
npm run test:coverage

# Watch mode
npm run test:watch

# Focused suites
npm test -- tests/unit/rules
npm test -- tests/integration/reward.api.test.ts
npm test -- tests/integration/edge-case-matrix.test.ts
```

CI runs the same checks via [`.github/workflows/test.yml`](.github/workflows/test.yml) on push/PR.

### Test strategy

| Layer | What runs | Examples |
|-------|-----------|----------|
| Unit | Each rule + engine with mocks / `FixedClock` | `tests/unit/rules/`, `tests/unit/engine/` |
| Integration | HTTP + seeded data via supertest | `reward.api.test.ts`, `edge-case-matrix.test.ts` |

**Rule boundaries covered in unit tests**

| Rule | Boundary | Expected |
|------|----------|----------|
| New User Kickstart | Signup 1h / 23h59m / 24h / 25h ago | apply / apply / no / no |
| Flash Boost | Local 19:59 / 20:00 / 22:30 / 23:00 / 23:01 | no / yes / yes / no / no |
| Deal Closer | No orders / pending only / completed only / pending + completed | no / yes / no / yes |

**Automated edge-case matrix** (`tests/integration/edge-case-matrix.test.ts`)

| # | Scenario | Expected boosts |
|---|----------|-----------------|
| 1 | New user, flash hour, pending order | kickstart + flash + deal-closer |
| 2 | Old user, flash hour, no order | flash only |
| 3 | New user, noon, pending order | kickstart + deal-closer |
| 4 | Old user, noon, no order | none |
| 5 | Invalid `userId` | HTTP 404 |
| 6 | Empty `userId` in body | HTTP 400 |

Tests use **`FixedClock`** and local `Date` constructors so time windows are deterministic without mocking `Date` globally.

### Manual API testing with curl

| Step | Command |
|------|---------|
| Health | `curl http://localhost:3000/health` |
| Seed | `curl -X POST http://localhost:3000/api/v1/admin/seed` |
| Get user | `curl http://localhost:3000/api/v1/users/user-new-001` |
| List orders | `curl http://localhost:3000/api/v1/users/user-deal-001/gift-card-orders` |
| Calculate | `curl -X POST http://localhost:3000/api/v1/rewards/calculate -H "Content-Type: application/json" -d '{"userId":"user-new-001","partnerId":"partner-alpha"}'` |

### Postman

1. **POST** `http://localhost:3000/api/v1/admin/seed` (no body)
2. **POST** `http://localhost:3000/api/v1/rewards/calculate`
   - Header: `Content-Type: application/json`
   - Body (raw JSON):

```json
{
  "userId": "user-repeat-buyer-001",
  "partnerId": "partner-alpha"
}
```

### Seeded test users (after seed)

| userId | Scenario |
|--------|----------|
| `user-new-001` | Signed up ~2h ago → New User Kickstart |
| `user-loyal-001` | Signed up ~30 days ago → no kickstart |
| `user-deal-001` | Has pending gift card order → Deal Closer |
| `user-repeat-buyer-001` | Signed up ~4h ago; **1 completed + 1 pending** order |

Partner: **`partner-alpha`** (`baseRewardRate: 0.02`)

### Edge cases to try

| userId | Time (server local) | Expected boosts |
|--------|---------------------|-----------------|
| `user-repeat-buyer-001` | 20:00–22:59 | kickstart + flash + deal-closer → `finalRewardRate: 0.20` |
| `user-repeat-buyer-001` | Outside flash window | kickstart + deal-closer only → `0.10` |
| `user-loyal-001` | Any time | Usually none (or flash only during 20:00–23:00) |

Flash Boost window: **20:00–23:00 in the server’s local timezone** (23:00 exclusive). Uses the host OS or `TZ` env — not a hardcoded UTC or IST offset.

### Time & timezone behaviour

| Concern | Implementation |
|---------|----------------|
| Flash eligibility | Hour from `Date#getHours()` on the injectable `IClock` (system local time) |
| Flash reason text | Actual wall clock `HH:mm` via `formatLocalTime()` (e.g. `20:56`, not `20:00`) |
| Zone label in reason | IANA name from `Intl` (e.g. `Asia/Calcutta`, `America/New_York`) |
| `evaluatedAt` | Full ISO-8601 in local time with numeric offset via `toIsoStringInLocal()` (e.g. `2026-05-15T20:56:31.281+05:30`) |

**Example response** (`user-repeat-buyer-001` during flash window, server in India):

```json
{
  "baseRewardRate": 0.02,
  "appliedBoosts": [
    {
      "ruleId": "new-user-kickstart",
      "ruleName": "New User Kickstart",
      "boostRate": 0.05,
      "reason": "Account created 4 hour(s) ago; within 24-hour New User Kickstart window (+5%)."
    },
    {
      "ruleId": "flash-boost",
      "ruleName": "Flash Boost",
      "boostRate": 0.1,
      "reason": "Current time 20:56 local is within Flash Boost window (20:00–23:00 local time (Asia/Calcutta, end exclusive)) (+10%)."
    },
    {
      "ruleId": "deal-closer",
      "ruleName": "Deal Closer",
      "boostRate": 0.03,
      "reason": "Gift card order order-pending-repeat-002 is pending payment (+3%)."
    }
  ],
  "finalRewardRate": 0.2,
  "evaluatedAt": "2026-05-15T20:56:31.281+05:30"
}
```

To pin timezone in dev:

```bash
TZ=Asia/Kolkata npm run dev
```

---

## Reward calculation

```
finalRewardRate = baseRewardRate + Σ(applied boostRate)
```

| Rule | ID | Boost | When it applies |
|------|-----|-------|-----------------|
| New User Kickstart | `new-user-kickstart` | +5% | Signup &lt; 24 hours ago |
| Flash Boost | `flash-boost` | +10% | 20:00–23:00 server local time |
| Deal Closer | `deal-closer` | +3% | Any **pending** gift card order |

Completed orders do **not** block Deal Closer on a newer pending order.

---

## API reference

Base URL: `http://localhost:3000` (override with `PORT`).

### Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check → `{ "status": "ok" }` |
| POST | `/api/v1/admin/seed` | Load demo fixtures (idempotent) |
| POST | `/api/v1/users` | Create user |
| GET | `/api/v1/users/:userId` | Get user |
| POST | `/api/v1/partners` | Create partner |
| GET | `/api/v1/partners/:partnerId` | Get partner |
| POST | `/api/v1/gift-card-orders` | Create order |
| GET | `/api/v1/gift-card-orders/:orderId` | Get order |
| GET | `/api/v1/users/:userId/gift-card-orders` | List orders for user → `{ "orders": [...] }` |
| POST | `/api/v1/rewards/calculate` | **Calculate final reward rate** |

**Common errors:** **400** validation · **404** not found · **409** duplicate id · **500** unexpected

### Create user

`POST /api/v1/users`

```json
{
  "userId": "user-custom-001",
  "signedUpAt": "2026-05-15T10:00:00.000Z",
  "displayName": "Optional Name"
}
```

### Create partner

`POST /api/v1/partners`

```json
{
  "partnerId": "partner-beta",
  "baseRewardRate": 0.025
}
```

### Create gift card order

`POST /api/v1/gift-card-orders`

```json
{
  "orderId": "order-001",
  "userId": "user-deal-001",
  "createdAt": "2026-05-15T11:00:00.000Z",
  "paymentStatus": "pending"
}
```

`paymentStatus`: `pending` | `completed`

### Seed demo data

`POST /api/v1/admin/seed` — skips entities that already exist.

```json
{
  "message": "Seed completed",
  "usersCreated": 4,
  "partnersCreated": 1,
  "ordersCreated": 3
}
```

**Seeded order IDs:** `order-pending-001` (pending, `user-deal-001`) · `order-completed-repeat-001` (completed, repeat buyer) · `order-pending-repeat-002` (pending, repeat buyer)

### Calculate reward rate

`POST /api/v1/rewards/calculate` — **POST only** (browser GET will fail).

**Request**

```json
{
  "userId": "user-new-001",
  "partnerId": "partner-alpha"
}
```

**Response 200**

| Field | Description |
|-------|-------------|
| `baseRewardRate` | Partner base (decimal, `0.02` = 2%) |
| `appliedBoosts[]` | Rules that applied (`ruleId`, `ruleName`, `boostRate`, `reason`) |
| `finalRewardRate` | `baseRewardRate + sum(boostRate)` |
| `evaluatedAt` | ISO-8601 in server local time with numeric offset |

**Errors:** 400 invalid body · 404 unknown user/partner · 500 unexpected

---

## Architecture

```
Client → Express (Zod) → Controllers → PromotionEngine → IRewardRule strategies
                                        ↘ In-memory repositories
                                        ↘ IClock + local-time helpers
```

1. Load user and partner from repositories (404 if missing).
2. Build `RuleContext` (user, partner, clock, order repo).
3. Run each registered rule; collect boosts where `applies === true`.
4. Return `baseRewardRate`, `appliedBoosts`, `finalRewardRate`, `evaluatedAt`.

### SOLID mapping

| Principle | How it is applied |
|-----------|-------------------|
| **S** — Single Responsibility | Rules evaluate eligibility; engine aggregates; API handles HTTP; repos store data |
| **O** — Open/Closed | New `IRewardRule` + register in `createDefaultRules()`; engine unchanged |
| **L** — Liskov Substitution | Any `IRewardRule` works in the engine loop |
| **I** — Interface Segregation | Small interfaces: `IRewardRule`, `IClock`, repository interfaces |
| **D** — Dependency Inversion | Engine and rules depend on `IClock` / repos, not `Date` or globals |

### Key patterns

- **Strategy pattern** — one class per promotional rule  
- **Injectable clock** — `SystemClock` in production, `FixedClock` in tests  
- **System local time** — `src/engine/local-time.ts` (`getHourInLocal`, `formatLocalTime`, `toIsoStringInLocal`)  
- **Additive stacking** — `finalRewardRate = base + Σ(boostRate)`; rule order does not change the math  

### Project structure

```
src/
  api/           # Routes, controllers, middleware
  config/        # env (PORT, SEED_ON_STARTUP, TZ via process)
  data/          # Repositories + in-memory seed
  domain/        # Types
  engine/        # PromotionEngine, IClock, local-time helpers
  rules/         # Rule strategies + createDefaultRules()
  validation/    # Zod schemas
tests/           # unit + integration (supertest)
```

### Adding a new rule

1. Add `src/rules/my-rule.rule.ts` implementing `IRewardRule`
2. Register in `src/rules/create-default-rules.ts`
3. Add unit tests under `tests/unit/rules/` and, if needed, an integration case

---

## AI-assisted development

This repository was built in two deliberate stages: **architecture and planning in ChatGPT**, then **phased implementation and hardening in Cursor**. The prompts below are representative of what was actually sent — not paraphrased one-liners — so reviewers can see how requirements were translated into code.

| Stage | Tool | Role |
|-------|------|------|
| Design | ChatGPT | Requirements, layering, API contracts, tradeoffs |
| Build | Cursor | Bootstrap → datastore → engine → rules → calculate API → tests → fixes |

---

### ChatGPT — system design & assignment breakdown

**Shared chat:** [Backend Design for AI Project (ChatGPT)](https://chatgpt.com/share/6a073226-20fc-8321-b4fd-71ae5d6f6c4f)

Before writing code, ChatGPT was used to turn the assignment into an implementable backend design:

- **Domain model** — `UserContext`, `PartnerContext`, `GiftCardOrder`, `PromotionBoost`, `RewardCalculationResult`
- **Rule engine shape** — `IRewardRule` strategy interface, `PromotionEngine` orchestrator, additive stacking (`final = base + Σ boosts`)
- **Three promotional rules** — kickstart (&lt; 24h), flash window (evening hours), deal closer (pending orders)
- **HTTP surface** — CRUD-style data APIs + `POST /api/v1/rewards/calculate`; Zod at the edge
- **Test strategy** — unit tests per rule with `FixedClock`; integration tests with `supertest`
- **Delivery order** — bootstrap → datastore → engine core → rules → calculate API → polish

That conversation produced the domain model, API shape, and folder layout used in this repository.

---

### Cursor — implementation prompts

Each block is a prompt (or close variant) used in the Cursor agent chat while building this repo.

#### Kickoff — full brief

> You are building a **Dynamic Promotion Engine** backend assignment in **Node.js 20+, TypeScript, Express, Zod, Jest, and supertest** — no frontend.
>
> **Core behaviour:** `finalRewardRate = partner.baseRewardRate + sum(boostRate)` for every promotional rule that applies. Rules must follow **SOLID** and the **Strategy pattern** so new promotions plug in without editing the engine (Open/Closed).
>
> **Rules to implement:**
> 1. **New User Kickstart** (`new-user-kickstart`) — +5% if the user signed up less than 24 hours ago (use an injectable clock).
> 2. **Flash Boost** (`flash-boost`) — +10% during a documented evening window (20:00–23:00, end exclusive).
> 3. **Deal Closer** (`deal-closer`) — +3% when the user has at least one **pending** gift card order; a completed order must **not** block a newer pending order.
>
> **Infrastructure:** in-memory repositories (`IUserRepository`, `IPartnerRepository`, `IGiftCardOrderRepository`), startup seed + `POST /api/v1/admin/seed`, global error handler (400 validation / 404 not found / 409 duplicate id). Document setup and API in the README and implement **incrementally** with tests after each milestone.

#### Phase 0 — bootstrap

> **Phase 0:** Initialize the project — strict TypeScript, Express app factory (`app.ts`) + `server.ts`, `GET /health` → `{ "status": "ok" }`, scripts `dev` / `build` / `start` / `test`, Jest + ts-jest, `.gitignore`, `.env.example` for `PORT` and `SEED_ON_STARTUP`. Exit when `npm run dev` and `npm test` both work.

#### Phase 1 — domain, datastore, data API

> **Phase 1:** Add domain types, in-memory repository implementations, `seed.ts` with demo users/partners/orders (`user-new-001`, `user-loyal-001`, `user-deal-001`, `partner-alpha`), and HTTP routes: create/get users, partners, gift-card orders, list orders by user, and `POST /api/v1/admin/seed`. Validate bodies with Zod. Add repository unit tests and supertest integration tests. **Do not** implement reward calculation or rules yet.

#### Phase 2 — rule engine core

> **Phase 2:** Implement `IRewardRule`, `RuleEvaluationResult`, `RuleContext` / `RuleDependencies`, `buildRuleContext()`, `PromotionEngine` in `src/engine/`, and `IClock` (`SystemClock` + `FixedClock` for tests). The engine loops rules, collects boosts where `applies === true`, and returns `RewardCalculationResult`. Unit-test with mock rules (always apply / never apply). No concrete business rules yet.

#### Phase 3 — three promotional rules

> **Phase 3:** Implement `NewUserKickstartRule`, `FlashBoostRule`, and `DealCloserRule` as separate files under `src/rules/`, register them in `createDefaultRules()`. Unit-test each rule with `FixedClock` and in-memory repos. Cover boundaries: signup at 24h, flash at 19:59 / 20:00 / 23:00 / 23:01, pending vs completed orders, and all three rules applying together (`0.02 + 0.05 + 0.10 + 0.03 = 0.20`).

#### Phase 3 — repeat buyer & Deal Closer nuance

> Extend seed and tests for **`user-repeat-buyer-001`**: signed up ~4 hours ago, **one completed** gift card order and **one new pending** order. Deal Closer must apply on the pending order — completed history must not disqualify them. Add integration coverage and document the scenario in the README.

#### Phase 4 — calculate endpoint

> **Phase 4:** Wire `POST /api/v1/rewards/calculate` with Zod request/response schemas. Load user and partner from repos (404 if missing), run `PromotionEngine` with `createDefaultRules()`, return `baseRewardRate`, `appliedBoosts[]` with per-rule `reason`, `finalRewardRate`, and `evaluatedAt`. Compose dependencies in `app-config.ts`. Integration-test happy path and 404s.

#### Phase 5 — polish, CI, coverage

> **Phase 5:** Expand README (run, test, architecture, API reference), add the edge-case matrix as integration tests, GitHub Actions workflow for `npm test`, and `test:coverage` targeting full `src/` coverage.

#### Phase 3 / ops — manual testing

> Document how to manually test Phase 3 with **curl and Postman**: seed endpoint, sample `userId` / `partnerId`, and expected boosts. Call out that `POST /api/v1/rewards/calculate` is **POST-only** .

#### Refinement — response semantics & tests

> Walk through a sample `POST /api/v1/rewards/calculate` JSON response field-by-field (`baseRewardRate`, each boost, `finalRewardRate`, `evaluatedAt`). Add any missing unit/integration tests needed for 100% coverage on `src/`.

#### Refinement — system local timezone

> Do not hardcode UTC or IST. Use the **server’s system local timezone** (`Date#getHours()`, `Intl` for zone name) for Flash Boost (20:00–23:00 local) and return `evaluatedAt` as ISO-8601 with the host’s numeric offset. Tests should use local `Date` constructors so they stay valid in any `TZ`.

#### Refinement — accurate time in Flash Boost reasons

> Flash Boost `reason` must show the real local wall clock (`HH:mm` via `formatLocalTime`), not `${hour}:00`. Keep the promotional window as hour-based (20:00–23:00); only the human-readable reason should include minutes.

---

## Buggy AI suggestion — caught and corrected

During **Phase 3**, Cursor generated an initial **`DealCloserRule`** that looked reasonable in unit tests for “first-time pending buyers” but **silently underpaid repeat customers** — a production-grade logic bug, not a typo. I caught it while exercising the seeded **`user-repeat-buyer-001`** scenario, corrected the rule, and locked the behaviour in with dedicated tests.

### Assignment intent (what we actually needed)

> Deal Closer applies when the user has a **pending** gift card order. A **completed** order on an *older* purchase must **not** disqualify a **new** pending checkout.

The AI misread this as: *“if the user has ever completed a gift card payment, they are no longer eligible.”*

### What the AI generated (wrong)

Cursor’s first pass short-circuited on **any** completed order in the user’s history **before** checking for a pending one:

```typescript
// src/rules/deal-closer.rule.ts — AI-generated (WRONG)
async evaluate(context: RuleContext): Promise<RuleEvaluationResult> {
  const orders = await context.giftCardOrders.findByUserId(context.user.userId);
  const hasCompletedPurchase = orders.some((o) => o.paymentStatus === 'completed');

  if (hasCompletedPurchase) {
    return {
      applies: false,
      boostRate: BOOST_RATE,
      reason: 'User already completed a gift card purchase; Deal Closer is for first-time checkouts only.',
    };
  }

  const pendingOrder = orders.find((o) => o.paymentStatus === 'pending');
  // ...
}
```

That interpretation sounds plausible if you skim the brief, but it **bans every repeat buyer** who legitimately has both order types on file.

### Real-world impact (seeded repeat buyer)

Fixture: **`user-repeat-buyer-001`** — signed up ~4h ago, `order-completed-repeat-001` (completed), `order-pending-repeat-002` (pending), partner base **2%**.

| Scenario | Expected `finalRewardRate` | With buggy rule | Delta |
|----------|---------------------------|-----------------|-------|
| Flash hour (all 3 boosts) | **20%** (`0.02 + 0.05 + 0.10 + 0.03`) | **17%** (Deal Closer dropped) | **−3 pp** |
| Outside flash (kickstart + deal closer) | **10%** (`0.02 + 0.05 + 0.03`) | **7%** | **−3 pp** |

On a ₹10,000 gift-card face value, that is **₹300 less reward per transaction** for an actively converting repeat user — wrong rule, wrong money, and **no error response** (HTTP 200 with an incorrect rate).

### How I found it

1. Seeded data and called `POST /api/v1/rewards/calculate` for `user-repeat-buyer-001` during flash hour.
2. Response showed only **two** boosts — `deal-closer` missing despite `order-pending-repeat-002` being pending.
3. Traced `DealCloserRule` and saw the early `hasCompletedPurchase` guard.

### Correction I applied

Removed the “ever completed” gate. Eligibility is **only** “exists at least one pending order” (first match is enough for the reason string):

```typescript
// src/rules/deal-closer.rule.ts — corrected (current repo)
const orders = await context.giftCardOrders.findByUserId(context.user.userId);
const pendingOrder = orders.find((order) => order.paymentStatus === 'pending');

if (pendingOrder) {
  return {
    applies: true,
    boostRate: BOOST_RATE,
    reason: `Gift card order ${pendingOrder.orderId} is pending payment (+3%).`,
  };
}
```

### Tests added to prevent regression

| Test | File | Asserts |
|------|------|---------|
| Pending + completed → applies | `tests/unit/rules/deal-closer.rule.test.ts` | Boost applies; reason references pending `orderId` |
| Repeat buyer seed scenario | same | `order-pending-repeat-002` qualifies after completed `order-completed-repeat-001` |
| Completed-only user → no boost | same + `reward.api.test.ts` | No false positive when history is 100% completed |
| Full stack at flash hour | `tests/integration/reward.api.test.ts` | Three boosts, `finalRewardRate ≈ 0.20` |
| Edge matrix #1 / #3 | `tests/integration/edge-case-matrix.test.ts` | With / without flash, deal-closer present when pending exists |

### Verification

```bash
npm test -- tests/unit/rules/deal-closer.rule.test.ts
npm test -- tests/integration/reward.api.test.ts
```

All **71** tests pass; repeat buyer now receives Deal Closer on the **new** pending order.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server (`tsx watch`) |
| `npm run build` | Compile to `dist/` |
| `npm start` | Run compiled server |
| `npm test` | Run Jest |
| `npm run test:watch` | Jest watch |
| `npm run test:coverage` | Jest + coverage |

---
