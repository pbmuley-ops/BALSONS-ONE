# BALSONS ONE — Enterprise Management & Project Execution Platform

**BEDS v3.0 compliant** · Offline-first · Local-first · Vanilla Web Stack

## Overview

BALSONS ONE is a complete enterprise platform connecting:

**Leads → Tenders → Clients → Contracts → Projects → Site Operations → Manpower → Equipment → Procurement → Stores → Logistics → Expenses → Billing → Payments → Profitability → Safety → Documents → Reports**

One application, one data model, one login, one **Project ID**, one audit system.

## Technology (BEDS v3.0)

| Allowed | Used |
|---------|------|
| HTML5 + CSS3 | ✓ |
| Vanilla JavaScript ES6+ | ✓ |
| IndexedDB | ✓ |
| SheetJS | ✓ (local `assets/lib`) |
| Chart.js | ✓ (local `assets/lib`) |
| JSON configuration | ✓ |

**Not used:** React, Vue, Angular, Bootstrap, jQuery, Node.js runtime, Firebase, Supabase, MySQL, PostgreSQL, MongoDB.

## Architecture

```
UI → Services → Business Logic → Validation → Repository/Data → IndexedDB
```

- No business logic inside HTML
- No hardcoded business rules in views
- Configuration-driven modules, roles, permissions, schema

## Run

Serve the folder over HTTP (required for `fetch` of JSON config and ES module-free relative loads):

```bash
cd /workspace
python3 -m http.server 8080
```

Open `http://localhost:8080/`

### Demo login

| User | Password | Role |
|------|----------|------|
| admin | admin123 | Admin |
| director | director123 | Director/MD |
| pm | pm123 | Project Manager |
| commercial | comm123 | Commercial |
| finance | fin123 | Finance |
| hr | hr123 | HR |
| site | site123 | Site Manager |
| store | store123 | Store/Purchase |
| safety | safe123 | Safety |
| viewer | view123 | Viewer |
| auditor | audit123 | Auditor |

First admin login auto-loads demo data if no projects exist.

## Project structure

```
index.html
assets/css/
assets/js/config/     # JSON configuration (protected)
assets/js/core/       # DB, repository, validator, router, state
assets/js/business/   # Costing, commercial chain, health
assets/js/services/   # Auth, RBAC, audit, excel, backup, demo, entities
assets/js/ui/         # Shell + components
assets/js/modules/    # Feature modules
assets/lib/           # SheetJS + Chart.js
docs/
tests/
reports/
backup/
release/
```

## Core calculations

Automatically computed per Project ID:

- **Budget → Committed → Actual → Forecast → Variance → Profit → Margin**
- **Contract → Execution → Billing → Collection → Outstanding**
- **Project Health = GREEN / YELLOW / RED** with visible reasons

## Security

- Login / logout with hashed passwords (SHA-256)
- RBAC with 13 roles
- Input validation layer
- Full audit trail
- Admin-protected backup/restore and demo controls
- Configuration via JSON (not editable from UI arbitrarily)

## Excel

- Import → Validate → Preview → Commit → IndexedDB (SheetJS)
- Application → Filter → Report → Excel Export

## Backup / Restore

Full backup of **Data + Configuration + Users + Audit + Application State** with checksum validation and history.

## Demo vs Live

Demo records carry `isDemo: true`. Settings key `demoSeeded` / `dataMode` separates modes. Clear demo from **Administration → Demo Mode**.

## Documentation

See `docs/` for BEDS compliance checklist, module map, and workflow guide.
