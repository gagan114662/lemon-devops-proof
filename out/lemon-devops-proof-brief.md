# Lemon.io Senior DevOps Proof

Buyer: Lemon.io
Target route: Senior DevOps Engineer
Source: https://remotive.com/remote-jobs/devops/senior-devops-engineer-2090002

## What This Proves

- Deployment risk scoring across latency, error rate, failed deploys, test coverage, and IaC drift.
- Release gate output that separates normal ship, watch, manual review, and block decisions.
- Buyer-readable incident actions that can become a paid first milestone.

## Service Results

### checkout-api

- Change: Node runtime upgrade plus feature flag cleanup
- Severity: ship
- Risk score: 8
- Reasons: high release frequency today
- Required action: Ship normally and archive evidence.

### worker-queue

- Change: Queue concurrency increase for async lead enrichment
- Severity: block
- Risk score: 100
- Reasons: recent deploy failures, elevated error rate, latency regression risk, test coverage below release gate, infrastructure drift present
- Required action: Block deploy, reconcile IaC drift, add missing alarm, and run a rollback rehearsal.

### internal-admin

- Change: Admin audit-log export
- Severity: ship
- Risk score: 0
- Reasons: within normal deployment limits
- Required action: Ship normally and archive evidence.

## QA

```json
{
  "service_count": 3,
  "has_blocking_case": true,
  "all_have_required_actions": true,
  "all_have_numeric_risk": true,
  "drift_findings": 2,
  "release_gate_count": 1
}
```
