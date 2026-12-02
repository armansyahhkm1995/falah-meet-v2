# Vmeet Docs

Aplikasi video meeting internal berbasis LiveKit dengan SSO SD-ERP.

## Keputusan arsitektur

- [Vmeet (2026)](adr/vmeet-2026.md): LiveKit + SSO SD-ERP, temuan, risiko, langkah awal

## Deploy

- [Permintaan ke infra](deploy/permintaan-infra.md): checklist jaringan untuk online (diserahkan ke infra)
- [LiveKit self-host di 10.70.0.29](deploy/livekit-selfhost-10.70.0.29.md): kondisi server, konfigurasi, verifikasi

## SOP engineering

| Area | Dokumen |
|----|----|
| Git (branch, commit) | [git.md](sop/git.md) |
| ADR | [adr.md](sop/adr.md) |
| RND | [rnd.md](sop/rnd.md) |
| Penamaan REST API | [rest-api-naming.md](sop/rest-api-naming.md) |
| Backend | [Core Standards](sop/backend/README.md), [Common](sop/backend/common.md), [Node.js](sop/backend/nodejs.md), [Go](sop/backend/go.md), [PHP](sop/backend/php.md), [Python](sop/backend/python.md) |
| Arsitektur monolith | [Standard](sop/backend/monolith/architecture-standard.md), [Modular Layered](sop/backend/monolith/modular-layered-monolith.md), [Ringkas](sop/backend/monolith/monolith.md) |
| Database | [RDBMS](sop/database/README.md), [Perancangan DB](sop/database/perancangan-database.md) |
| Frontend | [Standard](sop/frontend/README.md), [MR checklist](sop/frontend/merge-request-checklist.md), [useEffect](sop/frontend/useeffect-guidelines.md) |

`sop/backend/microservices.md` masih kosong (placeholder dari sumber asli).
