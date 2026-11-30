# AI_COST_AND_QUOTA_CONTROL.md — Micro-USD Budget & Quota Protection

## 1. Budget Architecture & Free-Tier Guardrails

To prevent accidental credit card charges or cloud provider billing spikes, Trendline enforces strict cost management in `packages/domain/src/ai/aiBudgetService.ts`.

### 1.1 Free-Tier Default Mode
By default in all non-production and testing environments:
- `AI_ALLOW_PAID_REQUESTS=false`
- `AI_DAILY_BUDGET_USD=0`
- `AI_MONTHLY_BUDGET_USD=0`

Under this policy, all generation requests operate at \$0 cost (using Gemini Free Tier quotas or Mock simulation). Any operation attempting to incur a paid charge is rejected with `AiBudgetExceededError`.

## 2. Micro-USD Accounting (`microUsd`)

All AI token costs and billing limits are tracked as integer `microUsd` (\$1.00 USD = 1,000,000 micro-USD) in MongoDB (`AiBudget` collection):
- **Gemini 2.5 Flash Rates:**
  - Input: \$0.075 / 1M tokens = 0.075 micro-USD / token
  - Output: \$0.30 / 1M tokens = 0.30 micro-USD / token
- **Storage in MongoDB:**
  ```typescript
  {
    periodType: 'daily',
    periodKey: '2026-11-28',
    spentMicroUsd: 0,
    reservedMicroUsd: 0,
    lastResetAt: ISODate("...")
  }
  ```

## 3. Two-Phase Reservation Protocol

To avoid race conditions under concurrent requests:
1. **Reservation Phase (`reserveBudget`):** Atomically checks that `spent + reserved + estimated <= limit` and increments `reservedMicroUsd`.
2. **Commit Phase (`commitBudget`):** When the AI provider finishes and returns actual token counts, decrements `reservedMicroUsd` and increments `spentMicroUsd` with exact actual cost.
3. **Rollback Phase (`releaseBudget`):** If an API call fails or times out, the reserved funds are released immediately.
