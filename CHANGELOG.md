# Changelog

การเปลี่ยนแปลงที่สำคัญของ parent suite จะบันทึกไว้ในไฟล์นี้ โดยยึดรูปแบบ
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) และใช้
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) เมื่อเริ่มออก release

## [Unreleased]

### Added

- Admin มี UI component กลางครบชุด ดูของจริงที่ `/ui-components` และคู่มือเลือกใช้ที่ `admin/docs/ui-components.md` (admin `7bde010`, `2856b5a`)

### Changed

- ปรับหน้าตา Admin ใหม่ทั้งโหมดสว่าง มืด และมือถือ (admin `7bde010`)
- การลบ ยกเลิก ระงับ และทิ้งงานที่ยังไม่บันทึก ถามด้วยกล่องของระบบเองแทนกล่องของเบราว์เซอร์ ช่องรหัสผ่านกดดูได้ และตั้งเวลาเผยแพร่ด้วยตัวเลือกวันเวลาใหม่ (admin `81af7eb`)

### Fixed

- อัปโหลดไฟล์จาก Admin ได้เมื่อ Admin กับ API อยู่คนละ origin และชื่อไฟล์เป็นภาษาใดก็ได้ `X-File-Name` เปลี่ยนเป็น UTF-8 แบบ percent-encoded (api `5011754`, admin `fa57766`)

## [0.2.0] - 2027-01-01

Milestone 4: โมดูลเสริมครบ 8 ตัว (ปิดเป็นค่าเริ่มต้น), Redis, metrics และเนื้อหาที่แก้ได้ครบวงจร

| component | tag | commit |
|---|---|---|
| api | `v0.2.0` | `5de043d` |
| admin | `v0.2.0` | `939052c` |
| site | `v0.2.0` | `01966f2` |

**อัปเกรดจาก 0.1.0:** backup แล้วรัน migrate ก่อนเปิดเวอร์ชันใหม่, ใช้ `docker-compose.yml` ชุดใหม่ของแต่ละ repo และเทียบ `.env.example`,
แล้วเพิ่มสิทธิ์ของโมดูลที่เปิดใช้ให้ role เดิมที่หน้า Roles

### Added

- สมัครสมาชิกเองเปิดเป็นค่าเริ่มต้น (`IDENTITY_REGISTRATION_ENABLED=true`) คนสมัครใหม่ยังไม่มี role จนกว่าผู้ดูแลจะให้ (api `5cc8a0f`)
- Admin มีหน้า `/register`, `/forgot-password`, `/identity/activate`, `/identity/reset-password` และ `/awaiting-access` สำหรับบัญชีที่ยังไม่มี role (admin `0d66253`)
- โมดูลเสริม `api_keys` (เปิดด้วย `MODULES_ENABLED=api_keys`): สร้าง API key ที่จำกัดสิทธิ์ได้ ส่งแบบ `Authorization: Bearer ak_…` ได้เฉพาะ route ที่มี permission guard สิทธิ์จริง = scope ของคีย์ ∩ สิทธิ์ปัจจุบันของเจ้าของ คีย์ถือสิทธิ์ identity/authorization/accounts/api_keys ไม่ได้ บันทึก audit `apikeys.key.created` / `apikeys.key.revoked` (api `c8f6026`)
- Admin มีหน้า `/api-keys` สร้าง (แสดง token ครั้งเดียว) ดูรายการ และยกเลิกคีย์ เข้าจากเมนูบัญชี (admin `c0a8ec2`)
- โมดูลเสริม `feature_flags` (เปิดด้วย `MODULES_ENABLED=feature_flags`): flag แบบเปิด/ปิดและทยอยปล่อยเป็นเปอร์เซ็นต์ จัดการที่ `/feature-flags`, อ่านผลของผู้ใช้ที่ `GET /api/v1/me/feature-flags` และ flag สาธารณะที่ `GET /api/v1/public/flags` มี audit และกันแก้ทับกัน (api `40f420b`)
- Admin มีหน้า `/feature-flags` (admin `f9cf85c`)
- Redis แบบเลือกใช้ (`REDIS_ENABLED=true`, ปิดเป็นค่าเริ่มต้น): connection กลางสำหรับ driver ที่จะตามมา Redis ล่มไม่ทำให้ API หยุดรับ request และต้องตั้งรหัสผ่านจริงนอก development/test (api `6e65a45`)
- `CACHE_STORE=redis` เก็บ cache ของข้อมูลสาธารณะใน Redis ร่วมกันทุก instance (ค่าเริ่มต้น `memory`); key ขึ้นต้นด้วย `APP_NAME` และ Redis ล่มถือเป็น cache miss (api `887bb5f`)
- `RATE_LIMIT_STORE=redis` นับ rate limit รวมทุก instance (ค่าเริ่มต้น `memory`); Redis ล่มแล้วแต่ละ instance นับเองชั่วคราว และเปิดได้จาก `.env` ของ InfraStack (api `8893407`)
- `SESSION_STORE=redis` เก็บ session ใน Redis (ค่าเริ่มต้น `database`); Redis ล่ม = ล็อกอินไม่ได้และ `/readyz` เป็น 503 ข้อมูลหาย = ต้องล็อกอินใหม่ ค่าอื่นที่ไม่รู้จักทำให้ API ไม่ start (api `2a12a0b`)
- `METRICS_LISTEN` เปิด Prometheus metrics ที่ `/metrics` บน port ภายในแยกต่างหาก (ค่าเริ่มต้นปิด); port สาธารณะไม่มี `/metrics` และ label ไม่มี id, path ดิบ หรืออีเมล (api `ed8ee21`)
- `compose.dev.yml` มี profile `full` ที่เปิด Redis และโมดูลเสริมทุกตัวด้วย `.env.full.example`; ค่าเริ่มต้นไม่เปลี่ยนและไม่ใช้ Redis
- เทสต์เปิด API จริงกับฐานข้อมูลจริงทุกแบบ: ไม่มีโมดูลเสริม, ทีละตัว, ทุกตัว และปิดกลับ (api `4e55727`)
- api: event ของระบบ (`content.published`, `content.unpublished`, `content.deleted`, `media.finalized`, `account.created`) เก็บใน `outbox_events` ใน transaction เดียวกับการแก้ข้อมูล แล้วส่งซ้ำได้จนสำเร็จ; งานเบื้องหลังรันใน API เอง ไม่ต้องมี worker แยก ต้องรัน migrate ก่อนเปิดเวอร์ชันนี้ (api `d795302`)
- Optional module `search`: ค้นเนื้อหาภาษาไทยและอังกฤษจากข้อความข้างใน ทั้งแบบสาธารณะ (เฉพาะที่เผยแพร่แล้ว) และใน Admin (ทุกสถานะ); เปิดด้วย `MODULES_ENABLED=search`; ต้องรัน migrate (api `dd413bb`)
- หน้าค้นหาบน Site `/{locale}/search/` และลิงก์ในเมนู แสดงเมื่อ API เปิด `search` (site `92d2581`)
- Optional module `webhooks`: แจ้งระบบอื่นเมื่อเนื้อหา/สื่อ/บัญชีเปลี่ยน มีลายเซ็น ลองส่งใหม่เอง และดูประวัติการส่งได้ใน Admin; เปิดด้วย `MODULES_ENABLED=webhooks` + `WEBHOOK_ENCRYPTION_KEYS_B64`; ต้องรัน migrate (api `c4a8511`)
- บล็อกเนื้อหาทุกแบบแก้ด้วยฟอร์มใน Admin เลือกรูปจากคลังได้ และ Site แสดงทุกแบบ; รูปของเนื้อหาที่เผยแพร่เปิดดูได้โดยไม่ต้อง login (api `a89bb37`, admin `7b14a50`, site `f2df6e9`)
- ประวัติเนื้อหา: เก็บทุกครั้งที่บันทึก ใส่หมายเหตุ ดูตัวอย่าง และย้อนกลับได้ (api `494c705`, admin `3475e0b`)
- Admin เพิ่มภาษาให้หน้าเดิมได้ (admin `f2c2865`)
- โมดูลเสริม `import_export`: ย้ายเนื้อหาและการตั้งค่าด้วยไฟล์เดียว ตรวจก่อนนำเข้า ของที่นำเข้าเป็นฉบับร่าง (api `0d1eb85`, admin `f2c2865`)
- โมดูลเสริม `analytics`: นับการเปิดหน้ารายวันหลังผู้ชมกดยินยอม ไม่เก็บ IP, cookie หรือข้อมูลของคน; Site มีแถบขอความยินยอมและโหลด flag สาธารณะ (api `6a38d7b`, admin `d183acc`, site `0be0d26`)
- โมดูลเสริม `oidc`: เข้าสู่ระบบด้วย Google หรือผู้ให้บริการ OpenID Connect อื่น ใช้กับบัญชีที่มีอยู่แล้วเท่านั้น MFA ยังทำงาน (api `1c71cda`, admin `9c8aa5d`)
- โมดูลเสริม `jwt`: access token 15 นาที สำหรับแอปมือถือหรือสคริปต์ และ `GET /api/v1/auth/jwks` (api `1c71cda`)
- กฎแจ้งเตือน Prometheus 7 ข้อ พร้อม [วิธีรับมือ](docs/operations/alerts.md) (api `990dc71`)
- เทสต์กับ server S3 จริงใน CI (api `990dc71`), เทสต์ migration ล้มระหว่าง deploy, เทสต์ความปลอดภัยของ container และ[บันทึกการซ้อมกู้](docs/operations/backup-restore.md)
- เทสต์ตรวจคำตอบของ API จริงกับ OpenAPI ทุก endpoint (api `92e5629`)

### Fixed

- Admin: หน้า Profile, Background jobs และ Notifications ใช้กับ API จริงไม่ได้เลย เพราะ API ตอบชื่อฟิลด์ผิดจากสัญญา และปฏิเสธ Notifications ของทุกคน (api `92e5629`)
- `GET /api/v1/accounts/current` ใช้ได้ตามสัญญา เดิม API เปิดไว้ที่ `/api/v1/account` ซึ่งไม่มีในเอกสารและถูกเอาออกแล้ว (api `92e5629`)
- แต่ละภาษาของเนื้อหาเผยแพร่แยกกัน: เดิมแก้หรือลบภาษาเดียว ภาษาอื่นหายจากเว็บทั้งหมด และภาษาที่สองเผยแพร่ไม่ได้ (api `9e19034`)
- API ตัวเก่ายังตอบ `/readyz` เป็น 200 ระหว่างที่ตัวใหม่ migrate: เดิมเป็น 503 ทันที เว็บจึงล่มช่วง deploy (api `89eab95`)
- `MODULES_ENABLED` และค่าของโมดูลเสริมใน `.env` ไปถึง container บน InfraStack: เดิมตั้งแล้วไม่มีผล (api `3c77811`)
- เวลา "เอาลงเมื่อ" ในตารางเวลาทำงานจริง: เดิมบันทึกไว้แต่เนื้อหายังอยู่บนเว็บ; Admin แสดงว่ารอเอาลงและยกเลิกได้; ถ้าเลยเวลาเอาลงก่อนได้เผยแพร่จะไม่เผยแพร่ ต้องรัน migrate ก่อนเปิดเวอร์ชันนี้ (api `01e5496`)
- ตั้งเวลาเผยแพร่ใช้งานได้จริง: เดิมสร้างตารางเวลาได้ 500 ทุกครั้ง และไม่มีอะไรเผยแพร่เมื่อถึงเวลา (api `889455a`)
- แก้เนื้อหาที่เผยแพร่แล้ว นำกลับมาเผยแพร่ใหม่ได้: เดิมทุกขั้นตอนได้ 409 และหน้าหายจากเว็บถาวร; เนื้อหาที่ค้างอยู่ให้กดบันทึกอีกครั้ง (api `c5d38fb`)
- เปิดหน้าแก้ไขเนื้อหาใน Admin ได้: เดิม API ตอบ 404 ทุกครั้ง (api `0b05f2a`)
- `compose.dev.yml`: API ไม่ start เพราะสร้างโฟลเดอร์เมลใน container แบบ read-only ไม่ได้ ตอนนี้ใช้ `/tmp/mail` (เมลทดสอบหายเมื่อ container ถูกสร้างใหม่)
- CI ของทั้ง 4 repo: เลิกเรียกเทสต์ที่ถูกลบไปแล้ว ตั้งรหัส seed ชั่วคราว และเทสต์ของ api/admin/site ไม่พึ่ง Windows หรือ `../api` อีก
- api image: รัน `apk upgrade` ตอน build เพื่อรับ security fix ของ Alpine ที่ออกหลัง digest ที่ pin ไว้ (api `7ecce7c`)
- ลิงก์ยืนยันอีเมลและรีเซ็ตรหัสผ่านชี้ไปที่ `PUBLIC_ORIGIN` ซึ่งไม่มีหน้ารองรับ ตอนนี้ชี้ไปที่ `ADMIN_ORIGIN` (api `5cc8a0f`)
- ความปลอดภัย: log ของ SQL พิมพ์ค่าจริง เช่น อีเมลที่ล็อกอินไม่สำเร็จ และ hash ของรหัสผ่านเมื่อคำสั่งช้าหรือพัง ตอนนี้ log ไม่มีค่าเหล่านี้ แต่ log เก่าอาจยังมีอยู่ (api `d1939c5`)
- ความปลอดภัย: ระงับสมาชิกบน MariaDB/MySQL แล้ว session เดิมไม่ถูกยกเลิก (PostgreSQL ไม่เป็น) (api `fb052a1`)
- สร้างเมนูจาก Admin ได้ 500 ทุกครั้ง เพราะ API สลับ account id กับ menu id ตอนบันทึก (api `6201d9d`)
- "ลืมรหัสผ่าน" ไม่เคยส่งอีเมลจริง ตอนนี้ส่งลิงก์รีเซ็ต (api `5cc8a0f`)
- api: แก้เทสต์ฐานข้อมูล 2 ตัวที่ล้มบน `main` ตั้งแต่เพิ่ม `api_keys` โดยไม่มีใครเห็น เพราะ CI ไม่ได้รันเทสต์กลุ่มนี้

- Admin Settings แสดง "Something went wrong" ทุกครั้ง: API ส่ง `Key/Value/Version` แทน `key/value/version` ตาม contract (api `500f667`)
- Sign out ไม่ทำงาน: admin ใช้ CSRF token ก่อน login ต่อ และหลัง reload `GET /auth/csrf` สร้าง session ใหม่ทับ cookie ทำให้ทุก mutation หลัง reload ล้ม ตอนนี้ API ออก token ใหม่ให้ session เดิม (api `f91fd59`) และ admin เก็บ token ที่ได้จาก login/MFA พร้อม retry หนึ่งครั้งเมื่อเจอ `csrf_invalid` (admin `8cb6049`)
- Admin ไม่แสดงข้อความ error และ field errors จริงจาก API เพราะไม่ได้แกะ `ErrorEnvelope` (admin `576bcaa`)

### Security

- api: ย้อนกลับไปข้อความเก่าได้ฉบับร่างเสมอ เดิมโค้ดคืนสถานะเผยแพร่โดยไม่ตรวจสิทธิ์เผยแพร่ (ยังไม่เคยเกิดจริง เพราะเดิมไม่มีประวัติให้ย้อน) (api `494c705`)
- api: อัป Go 1.26.12 และ `golang.org/x/net` 0.64.0 แก้ CVE-2026-97054 (request อาจทำให้ server ล่ม), CVE-2026-97044, CVE-2026-97047, CVE-2026-97053 — `govulncheck` ไม่มีรายการค้าง (api `428f2d7`)
- suite: อัป vitest 4.1.12, vite 8.1.7 และ transitive dependencies ที่มี advisory
- admin: อัป vite 8.1.7 (แก้ช่องโหว่รันโค้ดผ่าน dev server, GHSA-p4f5-76q4-ffq7), vitest 4.1.12 และ transitive dependencies ที่มี advisory (admin `c6d73b1`)
- site: อัป vitest 4.1.12 และ transitive dependencies ที่มี advisory (site `a2fb6ad`)
- site: override `css-select` 7.0.0, `css-what` 8.1.0, `domutils` 4.1.2 เพราะ svgo 4.1.0 ยังใช้ตัวที่มีช่องโหว่ (high 2 รายการ); อัป eslint 10.17.0 และ typescript-eslint 8.77.0 — audit ไม่มีรายการค้าง (site `16bfd04`)
- admin: อัป eslint, typescript-eslint และ @vue/test-utils; production ไม่มี advisory ค้าง เหลือ moderate 3 รายการใน dev dependency (`js-beautify` → `glob`/`minimatch`) ที่ต้นทางยังไม่แก้ (admin `69abfb1`)

### Changed

- admin/site: เพิ่ม `.gitattributes` ให้ไฟล์ข้อความเป็น LF ทุกระบบ เทสต์จึงผ่านบน Windows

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

- api: bootstrap ผู้ดูแลคนแรกล้มเหลวเมื่อมี optional module ที่ปิดอยู่
- api: `TestModuleStateRepositoryReconcilesAtomically` fail บน `main` ตั้งแต่เพิ่ม settings/notifications
- api: เพิ่ม `.gitattributes` ให้ checkout เป็น LF — release verification บน Windows ได้ checksum ตรง
- admin / site: patch OS package ใน Docker image (CVE)
- แก้ Admin API route และ release contract pin drift ระหว่าง parent กับ child repositories
- แก้ seed upsert ให้ใช้ PostgreSQL updates ได้ และจัดแนว UI API contract locks กับ API revision ปัจจุบัน

### Security

- suite: อัป vitest 4.1.12, vite 8.1.7 และ transitive dependencies ที่มี advisory
- เพิ่ม hardened deployment templates สำหรับ API, Admin และ Site พร้อม release checks ที่ปฏิเสธ unsafe manifest pins และตรวจ contract checksums ก่อนใช้งาน

### Removed

- `ops/infra-stack/`, `scripts/deploy-infra-stack.sh`, `scripts/deploy/` และ field `infraStack`
  ใน release manifest — แทนด้วย flow มาตรฐานของ InfraStack (build จาก source, rollback ด้วย `infra rollback`)
