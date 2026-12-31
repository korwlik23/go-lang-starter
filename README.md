# go-lang-starter

Starter suite สำหรับพัฒนา CMS, Back Office และ public website โดยแยกแต่ละ runtime
เป็น repository อิสระ แต่ pin เวอร์ชันที่ทำงานร่วมกันผ่าน parent Git superproject นี้

> สถานะปัจจุบัน:
>
> - ✅ Suite `v0.1.0` released on 2026-12-04; parent release pins are recorded in `CHANGELOG.md`
> - ✅ Milestone 1–3 มี implementation ใน parent และ child repositories แล้ว; M3 บันทึกผล author → review → publish → public flow, browser smoke และ database profile checks ไว้ในแผนและ integration evidence
> - ✅ มี local seed profiles สำหรับ foundation, permission matrix และ demo CMS พร้อม Compose/local setup lifecycle ตาม implementation ล่าสุด
> - 🟡 Personal baseline: registration/email verification (เปิด registration เป็นค่าเริ่มต้น; คนสมัครใหม่ยังไม่มี role), Admin user create/edit/reset และ SMTP/S3 adapters มี implementation ตาม status sync; native database dump/restore ยังเป็นงาน operator-run
> - 🟡 UI system remediation ทำ shared UI และ representative pilots แล้ว แต่ยังรอ visual approval ที่ Task 27; design spec ยังไม่มี approval record
> - 🚧 Milestone 4 มีแผน execution ที่อนุมัติแล้ว; แผน M4 §17 ระบุ A1/A2/A4/A5 + bootstrap fix ว่า release ใน `v0.1.0` แล้ว และ `api_keys`, `feature_flags`, `webhooks`, `search` เสร็จใน `main` แล้ว (ปิดเป็นค่าเริ่มต้น เปิดด้วย `MODULES_ENABLED=api_keys,feature_flags,webhooks,search`); Redis connection, cache, rate limit และ session (C1–C4) และ metrics (D1) เสร็จแล้ว; ชุด M4a ปิดแล้ว (F1–F6); M4b เริ่มแล้ว: event outbox (A3), webhooks (B3) และ search (B4) เสร็จ งานถัดไปคือหน้าค้นหาบน Site (E5) และ import/export (B5)
> - 🟡 Production deploy contract มี implementation แยกแล้ว แต่ live `D:\infra-stack` deployment, immutable GHCR image digests และ hosted CI/PR ยังไม่ผ่านการยืนยัน

## Repositories

| Path | Repository | Responsibility |
|---|---|---|
| `api/` | [go-api-starter](https://github.com/korwlik23/go-api-starter) | Go + Gin API และ source of truth ของ OpenAPI |
| `admin/` | [vue-vite-admin-starter](https://github.com/korwlik23/vue-vite-admin-starter) | Vue + Vite สำหรับ Admin/Back Office |
| `site/` | [astro-site-starter](https://github.com/korwlik23/astro-site-starter) | Astro สำหรับ Landing, Docs และ Public Site |

Parent repository รับผิดชอบเฉพาะ:

- การ pin child repositories ด้วย Git submodule
- compatibility และ release contract ของทั้ง suite
- integration verification และเอกสารส่วนกลาง
- orchestration สำหรับ local development และการเชื่อมต่อ `D:\infra-stack`

Parent ไม่มี application runtime และ child repositories ต้องไม่ import source code
ข้าม repository โดยตรง

## Clone

Clone พร้อม submodules:

```powershell
git clone --recurse-submodules https://github.com/korwlik23/go-lang-starter.git
Set-Location go-lang-starter
git submodule update --init --recursive
```

หาก clone parent มาก่อนแล้ว ให้รันเฉพาะคำสั่ง `git submodule update` ด้านบน

## Database profiles

- `postgresql` — primary profile
- `mariadb-xampp` — first-class local profile สำหรับ MariaDB ที่มากับ XAMPP
- `mysql-oracle` — compatibility profile ที่ผ่าน integration tests บน
  Oracle MySQL 8.4.11 แบบ disposable แล้ว

รายละเอียด runtime และเครื่องมือที่ตรวจแล้วอยู่ใน
[Development Prerequisites](docs/operations/development-prerequisites.md)

## Documentation

### Specifications and plans

- [Go starter design specification](docs/specs/2026-07-27-go-lang-starter-design.md)
- [Go starter implementation plan](docs/specs/2026-07-27-go-lang-starter-implementation-plan.md)
- [Milestone 1 — Foundation plan](docs/specs/2026-07-27-go-lang-starter-milestone-1-plan.md)
- [Predecessor starter review](docs/specs/2026-07-29-predecessor-starter-review.md)
- [Milestone 2 — Administration plan](docs/specs/2026-08-01-go-lang-starter-milestone-2-plan.md)
- [Milestone 3 — CMS/Public plan](docs/specs/2026-08-02-go-lang-starter-milestone-3-plan.md)
- [Milestone 4 — Optional/Production plan](docs/specs/2026-12-03-go-lang-starter-milestone-4-plan.md)
- [Personal Go Starter plan](docs/specs/2026-08-03-personal-go-starter-plan.md)
- [Production Deploy Contract design](docs/specs/2026-08-03-production-deploy-contract-design.md)
- [Production Deploy Contract implementation plan](docs/specs/2026-08-03-production-deploy-contract-plan.md)
- [Admin UI Component System design](docs/specs/2026-08-04-admin-ui-components-design.md)
- [Admin UI Component System plan](docs/specs/2026-08-04-admin-ui-components-plan.md)
- [Personal Baseline Additions design](docs/specs/2026-08-04-personal-baseline-additions-design.md)
- [Personal Baseline Additions plan](docs/specs/2026-08-04-personal-baseline-additions-plan.md)
- [UI System Remediation design](docs/specs/2026-08-09-ui-system-remediation-design.md)
- [UI System Remediation plan](docs/specs/2026-08-09-ui-system-remediation-plan.md)
- [Comprehensive Local Seed design](docs/specs/2026-08-16-comprehensive-local-seed-design.md)
- [Comprehensive Local Seed plan](docs/specs/2026-08-16-comprehensive-local-seed-plan.md)

### Operations

- [Backup and restore verification](docs/operations/backup-restore.md)
- [Database compatibility matrix](docs/operations/database-compatibility.md)
- [Development prerequisites](docs/operations/development-prerequisites.md)
- [InfraStack deployment contract](docs/operations/infra-stack.md)
- [Local development](docs/operations/local-development.md)
- [Local setup and verification](docs/operations/local-setup.md)
- [Milestone 3 runbook](docs/operations/milestone-3-runbook.md)
- [Optional modules](docs/operations/optional-modules.md)
- [Release operations](docs/operations/release.md)
- [Repository and release identifiers](docs/operations/repository-identifiers.md)

### Contracts

- [Milestone 3 public rendering contract](docs/contracts/milestone-3-public-rendering.md)
- [Milestone 3 publishing contract](docs/contracts/milestone-3-publishing.md)
- [OpenAPI contract](docs/contracts/openapi.md)
- [Release manifest contract](docs/contracts/release-manifest.md)

## Release policy

แต่ละ child repository มี version และ deployment lifecycle ของตัวเอง ส่วน release
ของ parent จะบันทึก exact child commit, SemVer, immutable image digest, API contract
checksum ที่ผ่าน compatibility verification ร่วมกัน · ติดตั้งบน server: `infra new <ชื่อ> cms-go`
(InfraStack — [docs/operations/infra-stack.md](docs/operations/infra-stack.md))

## Local quick start

เลือก PostgreSQL หรือ MariaDB profile แล้วทำตาม [Local development](docs/operations/local-development.md) ซึ่งครอบคลุม migration order, one-time permission-driven bootstrap, XAMPP และ troubleshooting
