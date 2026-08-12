# E2E Test Report — BALSONS ONE

**Date:** 2026-08-12  
**Result:** 48/48 PASS

## Coverage

- Startup performance (≤ 3s)
- Login / session
- Demo data load
- Dashboard render (≤ 2s)
- All 17 feature modules navigation
- Costing: Budget → Committed → Actual → Forecast → Variance → Profit → Margin
- Commercial: Contract → Execution → Billing → Collection → Outstanding
- Project Health GREEN/YELLOW/RED with reasons
- Workflow: Expense, Attendance, Invoice, Payment, Document
- SheetJS Excel parse/export availability
- Global search
- Backup create + checksum validation
- RBAC (viewer restrictions)
- Audit trail
- Built-in `Balsons.Tests.runAll()`

## How to re-run

```bash
python3 -m http.server 8080
npm install puppeteer-core@23 --no-save
node tests/e2e.cjs
```

Artifacts: `reports/e2e-results.json`
