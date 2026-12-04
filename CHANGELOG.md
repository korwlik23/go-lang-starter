# Changelog

การเปลี่ยนแปลงที่สำคัญของ parent suite จะบันทึกไว้ในไฟล์นี้ โดยยึดรูปแบบ
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) และใช้
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) เมื่อเริ่มออก release

## [Unreleased]

## [0.1.0] - 2026-12-04

เวอร์ชันแรกที่ใช้เป็น starter ได้: Milestone 1–3, ขอบเขต Personal และฐานของ optional modules (M4)

| component | tag | commit |
|---|---|---|
| api | `v0.1.0` | `58802bd` |
| admin | `v0.1.0` | `ebdf7a6` |
| site | `v0.1.0` | `7dd5e4e` |

### Added

- api: เปิด optional module ด้วย `MODULES_ENABLED` (ปิดเป็นค่า default), route ของ module ที่ปิดตอบ `404`
  และ test สัญญาการปิด module — ดู [docs/operations/optional-modules.md](docs/operations/optional-modules.md)
- api: `platform/outbound` HTTP client ที่ไม่ยอมเชื่อมต่อ address ภายใน (กัน SSRF)
- แผน Milestone 4 ([docs/specs/2026-12-03-go-lang-starter-milestone-4-plan.md](docs/specs/2026-12-03-go-lang-starter-milestone-4-plan.md))
- Approved architecture, security baseline และ Milestone 1 implementation plan
- Verified development prerequisites และ canonical repository identifiers
- Parent repository text, ignore และ documentation policies
- ติดตั้งบน server ด้วย `infra new <ชื่อ> cms-go` ของ InfraStack — แม่แบบ deploy อยู่ใน
  `deploy/infra-stack/` ของ api / admin / site ([docs/operations/infra-stack.md](docs/operations/infra-stack.md))

### Fixed

- api: bootstrap ผู้ดูแลคนแรกล้มเหลวเมื่อมี optional module ที่ปิดอยู่
- api: `TestModuleStateRepositoryReconcilesAtomically` fail บน `main` ตั้งแต่เพิ่ม settings/notifications
- api: เพิ่ม `.gitattributes` ให้ checkout เป็น LF — release verification บน Windows ได้ checksum ตรง
- admin / site: patch OS package ใน Docker image (CVE)

### Removed

- `ops/infra-stack/`, `scripts/deploy-infra-stack.sh`, `scripts/deploy/` และ field `infraStack`
  ใน release manifest — แทนด้วย flow มาตรฐานของ InfraStack (build จาก source, rollback ด้วย `infra rollback`)
