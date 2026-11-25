# Changelog

การเปลี่ยนแปลงที่สำคัญของ parent suite จะบันทึกไว้ในไฟล์นี้ โดยยึดรูปแบบ
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) และใช้
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) เมื่อเริ่มออก release

## [Unreleased]

### Added

- Approved architecture, security baseline และ Milestone 1 implementation plan
- Verified development prerequisites และ canonical repository identifiers
- Parent repository text, ignore และ documentation policies
- เพิ่ม suite release tooling สำหรับ pin child repositories, ตรวจ OpenAPI contracts และ validate release manifest
- เพิ่ม local Compose profiles ที่เลือก PostgreSQL หรือ MariaDB ได้ พร้อม setup, operations runbooks และ database compatibility evidence
- เพิ่ม Milestone 2 administration integration สำหรับ roles, permissions, users/memberships, settings, audit, jobs และ notifications
- เพิ่ม Milestone 3 publishing/public contracts และ cross-repository verification สำหรับ CMS workflow, localized rendering, preview และ cache behavior
- เพิ่ม personal operations baseline และ deterministic local seed profiles พร้อมเชื่อม lifecycle เข้ากับ Compose/local setup
- เพิ่ม Production Deploy Contract และ UI system remediation pilots สำหรับ Admin/Site

### Changed

- อัปเดต parent pins และ contract locks ให้สอดคล้องกับ API, Admin และ Site revisions
- ปรับ local Compose origins และ media storage ให้สอดคล้องกับ runtime contract

### Fixed

- แก้ Admin API route และ release contract pin drift ระหว่าง parent กับ child repositories
- แก้ seed upsert ให้ใช้ PostgreSQL updates ได้ และจัดแนว UI API contract locks กับ API revision ปัจจุบัน

### Security

- เพิ่ม hardened deployment templates สำหรับ API, Admin และ Site พร้อม release checks ที่ปฏิเสธ unsafe manifest pins และตรวจ contract checksums ก่อนใช้งาน
