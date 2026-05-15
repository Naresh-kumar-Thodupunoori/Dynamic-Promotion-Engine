# API Contract

## Base URL

`http://localhost:3000` (configurable via `PORT`)

## Endpoints

### Health check

`GET /health`

**Response 200**

```json
{
  "status": "ok"
}
```

---

## Data API (Phase 1)

### Create user

`POST /api/v1/users`

```json
{
  "userId": "user-custom-001",
  "signedUpAt": "2026-05-15T10:00:00.000Z",
  "displayName": "Optional Name",
  "email": "user@example.com"
}
```

**Response 201** — created user  
**409** — duplicate `userId`  
**400** — validation error

### Get user

`GET /api/v1/users/:userId` → **200** user | **404**

### Create partner

`POST /api/v1/partners`

```json
{
  "partnerId": "partner-beta",
  "baseRewardRate": 0.025
}
```

**Response 201** | **409** | **400**

### Get partner

`GET /api/v1/partners/:partnerId` → **200** | **404**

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
**404** if `userId` does not exist

### Get gift card order

`GET /api/v1/gift-card-orders/:orderId` → **200** | **404**

### List orders for user

`GET /api/v1/users/:userId/gift-card-orders`

```json
{
  "orders": [ /* GiftCardOrder[] */ ]
}
```

### Seed demo data

`POST /api/v1/admin/seed`

Idempotent: skips entities that already exist.

```json
{
  "message": "Seed completed",
  "usersCreated": 4,
  "partnersCreated": 1,
  "ordersCreated": 3
}
```

**Startup seed:** set `SEED_ON_STARTUP=true` (default when `NODE_ENV` is not `test`).

### Demo fixture IDs

| userId | Scenario |
|--------|----------|
| `user-new-001` | Signed up &lt; 24h ago |
| `user-loyal-001` | Signed up &gt; 24h ago |
| `user-deal-001` | Has pending gift card order |
| `user-repeat-buyer-001` | Signed up 4h ago; 1 completed + 1 new pending order |

| partnerId | baseRewardRate |
|-----------|----------------|
| `partner-alpha` | `0.02` |

| orderId | Notes |
|---------|--------|
| `order-pending-001` | Pending order for `user-deal-001` |
| `order-completed-repeat-001` | Completed first purchase for `user-repeat-buyer-001` |
| `order-pending-repeat-002` | New pending order (repeat attempt) for `user-repeat-buyer-001` |

**Postman — repeat buyer (all 3 boosts during 20:00–23:00 server local time):**

```json
{
  "userId": "user-repeat-buyer-001",
  "partnerId": "partner-alpha"
}
```

Expect `new-user-kickstart` (+5%), `flash-boost` (+10%), `deal-closer` (+3%) on the **pending** order — completed orders do not block Deal Closer.

---

### Calculate reward rate

`POST /api/v1/rewards/calculate`

Computes base rate, applicable promotional boosts, final rate, and per-rule reasoning.

#### Request

**Headers:** `Content-Type: application/json`

**Body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `userId` | string | yes | User identifier (must exist in datastore) |
| `partnerId` | string | yes | Partner identifier (must exist in datastore) |

**Example**

```json
{
  "userId": "user-new-001",
  "partnerId": "partner-alpha"
}
```

#### Response 200

| Field | Type | Description |
|-------|------|-------------|
| `baseRewardRate` | number | Partner base rate (decimal, e.g. `0.02` = 2%) |
| `appliedBoosts` | array | Rules that applied |
| `appliedBoosts[].ruleId` | string | Stable rule identifier |
| `appliedBoosts[].ruleName` | string | Human-readable name |
| `appliedBoosts[].boostRate` | number | Additive boost (e.g. `0.05`) |
| `appliedBoosts[].reason` | string | Why this rule applied (or skipped rules omitted) |
| `finalRewardRate` | number | `baseRewardRate + sum(boostRate)` |
| `evaluatedAt` | string | ISO-8601 timestamp in the **server’s local timezone** (numeric offset, e.g. `+05:30`) |

**Example — all rules apply**

```json
{
  "baseRewardRate": 0.02,
  "appliedBoosts": [
    {
      "ruleId": "new-user-kickstart",
      "ruleName": "New User Kickstart",
      "boostRate": 0.05,
      "reason": "Signed up 2 hours ago; within 24-hour kickstart window."
    },
    {
      "ruleId": "flash-boost",
      "ruleName": "Flash Boost",
      "boostRate": 0.1,
      "reason": "Current time 21:00 local is within Flash Boost window (20:00–23:00 local time (Asia/Kolkata, end exclusive)) (+10%)."
    },
    {
      "ruleId": "deal-closer",
      "ruleName": "Deal Closer",
      "boostRate": 0.03,
      "reason": "Gift card order order-xyz is pending payment."
    }
  ],
  "finalRewardRate": 0.2,
  "evaluatedAt": "2026-05-15T21:00:00-04:00"
}
```

**Example — no boosts**

```json
{
  "baseRewardRate": 0.02,
  "appliedBoosts": [],
  "finalRewardRate": 0.02,
  "evaluatedAt": "2026-05-10T14:00:00.000Z"
}
```

#### Errors

| Status | When | Body shape |
|--------|------|------------|
| 400 | Invalid JSON or Zod validation failure | `{ "error": "Validation failed", "details": [...] }` |
| 404 | Unknown `userId` or `partnerId` | `{ "error": "User not found" }` or partner variant |
| 500 | Unexpected server error | `{ "error": "Internal server error" }` |

---

## Zod schemas (reference)

Place in `src/validation/reward-calculate.schema.ts`.

```typescript
import { z } from 'zod';

export const CalculateRewardRequestSchema = z.object({
  userId: z.string().min(1),
  partnerId: z.string().min(1),
});

export const PromotionBoostSchema = z.object({
  ruleId: z.string(),
  ruleName: z.string(),
  boostRate: z.number().min(0).max(1),
  reason: z.string(),
});

export const CalculateRewardResponseSchema = z.object({
  baseRewardRate: z.number().min(0).max(1),
  appliedBoosts: z.array(PromotionBoostSchema),
  finalRewardRate: z.number().min(0),
  evaluatedAt: z.string().datetime(),
});

export type CalculateRewardRequest = z.infer<typeof CalculateRewardRequestSchema>;
export type CalculateRewardResponse = z.infer<typeof CalculateRewardResponseSchema>;
```

Optional: validate response in tests with `CalculateRewardResponseSchema.parse(body)`.

---

## Seed data IDs (for manual testing)

Document in README after seed is implemented:

| userId | Scenario |
|--------|----------|
| `user-new-001` | Signed up < 24h ago |
| `user-loyal-001` | Signed up > 24h ago |
| `user-deal-001` | Has pending gift card order |

| partnerId | baseRewardRate |
|-----------|----------------|
| `partner-alpha` | `0.02` |

---

## cURL examples

```bash
# Health
curl -s http://localhost:3000/health

# Calculate
curl -s -X POST http://localhost:3000/api/v1/rewards/calculate \
  -H "Content-Type: application/json" \
  -d '{"userId":"user-new-001","partnerId":"partner-alpha"}'
```

---

## README section outline (for Phase 5)

1. Project overview
2. Prerequisites (Node version)
3. Install & run (`npm i`, `npm run dev`, `npm test`)
4. API example (cURL)
5. Architecture (link to `docs/ARCHITECTURE.md`)
6. How to add a new rule
7. Design decisions (stacking, timezone)
8. Tradeoffs & future work
