# Changelog

การเปลี่ยนแปลงที่สำคัญของ parent suite จะบันทึกไว้ในไฟล์นี้ โดยยึดรูปแบบ
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) และใช้
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) เมื่อเริ่มออก release

## [Unreleased]

### Added

- Approved architecture, security baseline และ Milestone 1 implementation plan
- Verified development prerequisites และ canonical repository identifiers
- Parent repository text, ignore และ documentation policies
- ติดตั้งบน server ด้วย `infra new <ชื่อ> cms-go` ของ InfraStack — แม่แบบ deploy อยู่ใน
  `deploy/infra-stack/` ของ api / admin / site ([docs/operations/infra-stack.md](docs/operations/infra-stack.md))

### Removed

- `ops/infra-stack/`, `scripts/deploy-infra-stack.sh`, `scripts/deploy/` และ field `infraStack`
  ใน release manifest — แทนด้วย flow มาตรฐานของ InfraStack (build จาก source, rollback ด้วย `infra rollback`)
