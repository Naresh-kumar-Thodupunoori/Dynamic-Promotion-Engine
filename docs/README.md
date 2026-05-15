# Dynamic Promotion Engine — Documentation

Backend-only take-home: overlapping promotional rules applied to a base reward rate.

**Start here:** [../README.md](../README.md) for setup, API usage, and how to add rules.

## Documents

| Document | Purpose |
|----------|---------|
| [PHASED_PLAN.md](./PHASED_PLAN.md) | **Start here** — phase-by-phase implementation roadmap |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System design, folder structure, domain models, rule engine |
| [API.md](./API.md) | REST contract, request/response shapes, Zod schemas |
| [TESTING.md](./TESTING.md) | Test strategy, cases, and edge-case matrix |

## Quick stack

- Node.js + TypeScript
- Express.js
- Zod (validation)
- Jest (tests)
- In-memory datastore only

## Implementation order

Follow phases in [PHASED_PLAN.md](./PHASED_PLAN.md) sequentially. Each phase has exit criteria before moving on.
