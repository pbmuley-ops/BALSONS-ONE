# BEDS v3.0 Compliance Checklist — BALSONS ONE

| Requirement | Status | Evidence |
|-------------|--------|----------|
| HTML5 + CSS3 + Vanilla JS ES6+ | PASS | `index.html`, `assets/css`, `assets/js` |
| IndexedDB local-first | PASS | `assets/js/core/db.js` |
| SheetJS Excel | PASS | `assets/lib/xlsx.full.min.js`, `excel.service.js` |
| Chart.js | PASS | `assets/lib/chart.umd.min.js`, dashboard/reports |
| JSON configuration | PASS | `assets/js/config/*.json` |
| Architecture UI→Services→Logic→Validation→Repository→IDB | PASS | Layered folders |
| No business logic in HTML | PASS | HTML is shell only; logic in JS |
| No React/Vue/Angular/Bootstrap/jQuery/Node runtime/Firebase/SQL | PASS | Not present |
| One Project ID spine | PASS | `project.service.js`, schema indexes |
| Cost stack auto-calc | PASS | `business/costing.logic.js` |
| Commercial chain auto-calc | PASS | `business/commercial.logic.js` |
| Health GREEN/YELLOW/RED + reasons | PASS | `business/health.logic.js` |
| Login / RBAC / Audit | PASS | auth, rbac, audit services |
| Backup/Restore + checksum | PASS | `backup.service.js` |
| Demo mode separated | PASS | `demo.service.js`, `isDemo`, settings flags |
| Offline-capable vendor libs | PASS | Local `assets/lib` |
| Module coverage (all listed) | PASS | `assets/js/modules/*` |
| Print-ready reports | PASS | `@media print`, reports module |
| Light/Dark mode | PASS | `data-theme`, shell toggle |

## Performance targets

Tracked via `performance.now()` on startup and navigation (`app:ready`, `nav:perf` events).

| Metric | Target |
|--------|--------|
| Startup | ≤ 3s |
| Dashboard | ≤ 2s |
| Navigation | ≤ 1s |
| Save | ≤ 2s |
| Search | ≤ 2s |
| Reports | ≤ 10s |
