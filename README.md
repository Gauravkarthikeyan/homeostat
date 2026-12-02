# Homeostat

An autonomic software update and deployment system. It follows the MAPE-K loop
(Monitor, Analyze, Plan, Execute over shared Knowledge): every release is probed,
judged against targets, and then promoted or rolled back without a human.

- **`public/`** - interactive simulator. Ship a healthy, slow or failing release and watch the canary widen or roll back.
- **`public/lib/policy.js`** - the decision policy. Used by both the simulator and the real pipeline.
- **`api/health.js`** - health endpoint. Set `CHAOS_ERROR_RATE` / `CHAOS_LATENCY_MS` to ship a deliberately bad release.
- **`controller/`** - post-deploy gate used in CI.
- **`.github/workflows/`** - `ci.yml` (lint + tests) and `deploy.yml` (preview, gate, promote, verify, auto-rollback).

## Setup
Add repo secrets: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `PROD_URL`.

```bash
npm test
```
