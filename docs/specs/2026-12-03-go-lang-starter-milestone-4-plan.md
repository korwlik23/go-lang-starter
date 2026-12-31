# Implementation Plan: `go-lang-starter` Milestone 4 — Optional/Production

- สถานะ: Approved 2026-12-03 — D1–D5 ตามคำแนะนำใน §5.4; เริ่มที่ M4a
- วันที่: 2026-12-03
- Design ref: `docs/specs/2026-07-27-go-lang-starter-design.md` (§2.3, §18 Milestone 4)
- Master plan: `docs/specs/2026-07-27-go-lang-starter-implementation-plan.md` (§10)
- M3 ref: `docs/specs/2026-08-02-go-lang-starter-milestone-3-plan.md`
- Personal scope ref: `docs/specs/2026-08-03-personal-go-starter-plan.md`

## 1. Approved outcome ที่แผนนี้ยึด

M4 เติม optional modules และ production capability ให้ starter โดยยึดหลักว่า
**repo ที่ copy starter ไปต้องไม่แบกภาระของ feature ที่ไม่ได้ใช้**:

1. ทุก optional module เป็น `TierOptional`, `Disableable: true` และ **ปิดเป็นค่า default**
   เปิดด้วย config เท่านั้น ไม่ต้องแก้โค้ด (compile-in registry + config activation ตาม design §2.3)
2. module ที่ปิดอยู่: route ตอบ 404, job ไม่ถูก enqueue, Admin navigation ไม่แสดง,
   permission ไม่ปรากฏใน grant UI; schema และข้อมูลเดิมไม่ถูกลบ
3. provider ภายนอก (Redis, S3) เป็น adapter หลัง port เดิม ค่า default ยังเป็น in-memory/local
   ทำให้ `compose.dev.yml` รันได้โดยไม่ต้องมี service เพิ่ม
4. production hardening มีหลักฐานจริง: metrics ไม่ public, restore drill มี observed evidence,
   migration fail แล้วหยุดก่อน rollout

ลบ optional module ออกจาก fork ได้ด้วยการลบ directory ของ module + บรรทัด registry เดียว
และ structural test ต้องพิสูจน์ว่า core ไม่ import optional module

## 2. ขอบเขตที่ไม่รวม

- **Mail provider work ทั้งหมด** — starter ต้องแค่ "พร้อมให้ต่อเมล" ซึ่งมีอยู่แล้ว:
  - `api/internal/platform/mail` มี port `mail.Sender` และ `FileSender` (default `MAIL_DRIVER=local`)
  - SMTP adapter ที่มีอยู่คงไว้เป็น opt-in เท่านั้น ไม่แก้ ไม่เพิ่ม provider อื่น ไม่ทำ template/queue ของเมล
  - M4 ห้ามทำให้ feature ใดต้องมีเมลจึงจะใช้งานได้; ถ้า feature ใดต้องแจ้งเตือน ให้ส่งผ่าน
    `mail.Sender` หรือ notifications module เท่านั้น และต้องทำงานได้กับ `FileSender`
  - registration/email verification คงปิดเป็นค่า default ตาม Personal scope
- billing, subscription, tenant provisioning, impersonation (อยู่ใน Go SaaS project แยก)
- การแก้ `infra-stack` repo โดยตรง; M4 แก้ได้เฉพาะ `deploy/infra-stack/` ของแต่ละ child
- full-text search engine ภายนอก (Meilisearch/Elasticsearch) — ทำเป็น port ไว้ แต่ adapter
  แรกใช้ database (ดู §5.4)
- analytics ที่ส่งข้อมูลไป third party หรือ fingerprinting

## 3. Baseline และ preconditions

ก่อนเริ่ม Phase A ต้องผ่านทั้งหมด:

- Parent `main` ที่ `f50bc92` และ child commits:
  - API `9c5cfc14ebe023a5241040eebfb32c9bc4daf7de`
  - Admin `a92ff8a2dcefe7f9eb6c8d1e2e7bf1829275adb9`
  - Site `513f897caad6848d9a34fdd95d2c0500bbfb8452`
- test suite ของทั้ง 3 child และ parent integration (`vitest`, compose chain test) ผ่านบน baseline
- อัปเดตสถานะใน `2026-08-03-personal-go-starter-plan.md` และ
  `2026-08-04-personal-baseline-additions-plan.md` ให้ตรงกับโค้ดจริงก่อน
  (registration/verify email, SMTP/S3 adapter และ seed มีแล้ว แต่เอกสารยังติด 🟡)
- ผู้ใช้อนุมัติเอกสารนี้ และตอบ decisions ใน §5.4; approval ไม่รวมการ tag/push release

## 4. กติกาข้ามทุก task

ใช้กติกาเดียวกับ M3 §4.1 ทั้งหมด (`[S]`, `[P-x]`, `[TDD]` R→G→F, `[GEN]`, `[CFG]`, `[QA]`,
เพดานขนาดไฟล์ 500 บรรทัด / 15 public methods / Vue-Astro 200 บรรทัด) และเพิ่ม:

### 4.1 Optional-module invariants

- module อยู่ที่ `api/internal/modules/<id>/` โครงเดียวกับ module เดิม
  (`domain`, `application`, `ports`, `adapters`, `transport`, `manifest.go`, `migrations`)
- core/default module **ห้าม import** optional module; การสื่อสารข้ามใช้ capability หรือ
  domain event ที่ core ประกาศไว้แล้ว
- migrations ของ optional module รันเสมอ (schema พร้อม) แต่ route/job ทำงานเมื่อเปิดเท่านั้น
  เพื่อให้เปิด/ปิดได้โดยไม่ต้อง migrate ใหม่
- permission key ใช้ tier `optional` และตามรูปแบบ `<module>.<resource>.<action>.<scope>`
- config ใหม่ทุกตัวมีค่าใน `.env.example` พร้อม comment และ `example_env_test.go` ต้องผ่าน

### 4.2 Security invariants

- secret ทุกชนิด (API key, webhook signing secret, OIDC client secret, JWT signing key)
  เก็บเป็น hash หรือ encrypted ด้วย `platform/crypto`; แสดง plaintext ครั้งเดียวตอนสร้าง
- log/audit ห้ามมี secret, token หรือ high-cardinality identifier (`telemetry/redactor.go` ต้องครอบ)
- outbound HTTP (webhooks, OIDC discovery) ต้องผ่าน SSRF guard: ปฏิเสธ private/loopback/
  link-local/metadata IP หลัง DNS resolve, จำกัด redirect, timeout และ response size
- rate limit แยก bucket สำหรับ API key auth, webhook test-send และ OIDC callback

## 5. Contract decisions ที่ต้องตรึงก่อนเขียน code

### 5.1 Module catalog

| Module | Tier | ให้อะไร | พึ่งพา |
|---|---|---|---|
| `api_keys` | optional | machine credential แบบ scoped สำหรับเรียก API | authorization, audit |
| `webhooks` | optional | outbound event delivery แบบ signed + retry | operations jobs, audit |
| `feature_flags` | optional | boolean/percentage flag อ่านได้ทั้ง API/Admin/Site | settings |
| `import_export` | optional | export/import content + settings เป็น JSON bundle | publishing, media, jobs |
| `analytics` | optional | first-party page view แบบ consent-aware, aggregate only | settings |
| `search` | optional | public + admin content search ผ่าน `SearchIndex` port | publishing |
| `oidc` | optional | login ผ่าน OIDC provider (authorization code + PKCE) | identity |
| `jwt` | optional | short-lived access token สำหรับ client ที่ใช้ cookie ไม่ได้ | identity, api_keys (ถ้าเปิด) |

### 5.2 Config surface

```text
MODULES_ENABLED=                      # comma list เช่น api_keys,webhooks; ว่าง = ปิดทั้งหมด
REDIS_ENABLED=false                   # มีใน config แล้ว ยังไม่ถูกใช้
SESSION_STORE=database|redis
CACHE_DRIVER=memory|redis
RATE_LIMIT_DRIVER=memory|redis
METRICS_LISTEN=127.0.0.1:9090         # internal listener แยกจาก public port
SEARCH_DRIVER=database
OIDC_PROVIDERS=                       # ว่าง = ไม่มีปุ่ม SSO
JWT_SIGNING_KEY_FILE=
```

`MAIL_*` ไม่เปลี่ยน

### 5.3 Domain events ที่ webhooks/search/analytics subscribe

Event ที่ต้องมี: `content.published`, `content.unpublished`, `content.deleted`,
`media.finalized`, `account.created`, `account.disabled`

**แก้ไข 2026-12-03:** ตรวจโค้ดแล้ว **ยังไม่มี outbox** — ชื่ออย่าง `publishing.content.created`
เป็นเพียง audit action ดังนั้น Task A3 คือสร้าง transactional outbox ใหม่ (ตาราง `outbox_events`
เขียนใน transaction เดียวกับ use case + dispatcher job แบบ at-least-once) และย้ายไปเป็นงานแรกของ M4b
เพราะ M4a ไม่มี module ใดใช้ event

### 5.4 Decisions ที่ต้องให้ผู้ใช้ตอบก่อนเริ่ม (พร้อมคำแนะนำ)

| # | คำถาม | แนะนำ |
|---|---|---|
| D1 | `jwt` ใช้ทำอะไร: แทน session cookie ทั้งหมด หรือเป็นทางเลือกเสริมสำหรับ mobile/CLI | เสริมเท่านั้น; Admin ยังใช้ session cookie + CSRF |
| D2 | `search` adapter แรก | DB full-text (PostgreSQL `tsvector`, MariaDB `FULLTEXT`) ไม่เพิ่ม service |
| D3 | `analytics` เก็บอะไร | page view รายวันต่อ path/locale แบบ aggregate ไม่เก็บ IP/UA ดิบ, ต้องมี consent banner ใน Site |
| D4 | OIDC provider ที่ต้องทดสอบจริง | Google + Keycloak (local container ใน test) |
| D5 | ลำดับส่ง | แบ่งเป็น M4a/M4b/M4c ตาม §13 แต่ละชุดปิดงานแยกกันได้ |

**คำตอบ (2026-12-03):** ผู้ใช้อนุมัติตามคำแนะนำทุกข้อ D1–D5

## 6. Approved file/module layout

### API

```text
api/internal/modules/{api_keys,webhooks,feature_flags,import_export,analytics,search,oidc,jwt}/
api/internal/platform/redis/            # client + health, ใช้ร่วมโดย adapters ด้านล่าง
api/internal/platform/cache/redis.go
api/internal/platform/ratelimit/redis.go
api/internal/modules/identity/adapters/redis/session_repository.go
api/internal/platform/telemetry/metrics.go
api/internal/platform/httpserver/metrics_listener.go
api/internal/platform/outbound/          # SSRF-safe HTTP client สำหรับ webhooks/oidc
api/internal/app/dependencies_<module>.go # wiring อย่างเดียว ไม่มี business logic
```

### Admin

```text
admin/src/modules/{api-keys,webhooks,feature-flags,import-export,analytics,search}/
```

แต่ละ module ลงทะเบียน route/navigation ผ่าน `effective-permissions` + module state
เดิม ไม่ hard-code

### Site

```text
site/src/consent/          # consent banner + storage (analytics เท่านั้น)
site/src/search/           # search page ต่อ locale
site/src/flags/            # อ่าน public flags แบบ cached
```

## 7. Phase A — Optional-module foundation

### Task A1 — Module activation from config `[S][TDD]`
- อ่าน `MODULES_ENABLED`, validate ว่าเป็น optional module ที่รู้จัก, dependency ครบ
- RED: เปิด module ที่ dependency ปิดอยู่ → startup error ที่อ่านเข้าใจได้
- ผูกกับ module state ใน `operations` (DB state ชนะ config ไม่ได้: config คือเพดาน)

### Task A2 — Generic disable-behavior contract test `[S][TDD]`
- table-driven test ที่วนทุก optional manifest: ปิด → route 404, job ไม่ enqueue,
  permission ไม่ grant ได้, health ไม่ fail; เปิด → route ตอบตาม permission
- test นี้เป็น gate ของทุก module ใน Phase B (module ใหม่ผ่านอัตโนมัติเมื่อมี manifest)

### Task A3 — Transactional outbox + domain events `[S][TDD]` (ย้ายไปต้น M4b)
- ตาราง `outbox_events` (2 dialect) เขียนใน transaction เดียวกับ use case ผ่าน port ใน operations
- dispatcher job: claim แบบ lock, at-least-once, retry/backoff, idempotency key ต่อ event
- emit event ตาม §5.3 จาก owning module (publishing, media, identity/accounts)

### Task A4 — Structural guard `[S][CFG]`
- เพิ่มกฎใน `scripts/verify-structure.mjs`: core/default module ห้าม import optional module
- เพิ่ม doc `docs/operations/optional-modules.md`: เปิด/ปิด และวิธีลบ module ออกจาก fork

### Task A5 — SSRF-safe outbound client `[S][TDD]`
- `platform/outbound`: resolve-then-dial guard, deny private ranges, max redirects 3,
  timeout, body cap; RED tests ครบทุก range รวม IPv6 และ DNS rebinding

## 8. Phase B — Optional modules (API)

ทุก task ใน phase นี้: manifest → migrations (PostgreSQL + MariaDB parity) → domain →
application → HTTP → OpenAPI → ผ่าน A2

### Task B1 — `api_keys` `[S][TDD]`
- key format `<prefix>_<random>`; เก็บ prefix + hash; scope = subset ของ permission ผู้สร้าง
- expiry, revoke, last-used (เขียนแบบ batched), audit ทุก create/revoke
- auth middleware ลำดับ: session → api key; ห้าม API key ทำ mutation ที่ต้อง MFA step-up

**ดีไซน์ที่ตรึงหลังอ่านโค้ด (2026-12-03):**
- token `ak_<prefix>_<secret>` ส่งทาง `Authorization: Bearer`; lookup ด้วย prefix, เทียบ secret
  แบบ constant-time ผ่าน `platform/crypto.TokenCodec` (domain `api_keys.secret.v1`)
- core เพิ่ม extension point ใน `platform/middleware` โดยไม่ import api_keys: ตั้ง principal
  session และ **permission restriction** ใน context; `RequirePermission` ปฏิเสธ permission ที่อยู่นอก
  restriction; CSRF ข้ามเฉพาะ request ที่ยืนยันด้วย bearer และไม่มี session cookie
- ระบบยังไม่มี MFA step-up จึงใช้กฎแทน: scope ของ key ต้องเป็น subset ของสิทธิ์ผู้สร้าง และ
  **ห้ามมี permission ของ module `identity`, `authorization`, `accounts`, `api_keys`**
  (key สร้าง key, เปลี่ยนสิทธิ์ หรือแตะบัญชีผู้ใช้ไม่ได้)
- เมื่อเจ้าของ key ถูก disable หรือ authorization version เปลี่ยน key ใช้ไม่ได้ทันทีเหมือน session
- wiring: เมื่อ module เปิด `identity.authenticate`/`identity.csrf` ถูกห่อใน app ที่เดียว

### Task B2 — `feature_flags` `[P][TDD]`
- boolean + percentage rollout (stable hash ของ subject), flag แบบ public/admin-only
- `GET /api/v1/public/flags` คืนเฉพาะ public flags, cacheable

### Task B3 — `webhooks` `[S][TDD]`
- endpoint CRUD, event subscription, HMAC-SHA256 signature + timestamp header
- delivery เป็น job: exponential backoff, max attempts, auto-disable หลัง fail ต่อเนื่อง
- delivery log (status, latency, truncated response) พร้อม retention; test-send endpoint
- ใช้ `platform/outbound` เท่านั้น

### Task B4 — `search` `[P][TDD]`
- port `SearchIndex` (index, remove, query); adapter DB full-text ต่อ dialect
- subscribe content events เพื่อ index; reindex job; public query เห็นเฉพาะ published ตาม locale

### Task B5 — `import_export` `[S][TDD]`
- export bundle (content, taxonomy, navigation, settings, media metadata) เป็น job + checksum
- import: dry-run report ก่อน, conflict policy (skip/overwrite), transaction ต่อ entity, audit
- ไม่ export secret, session, api key, password hash

### Task B6 — `analytics` `[P][TDD]`
- ingest endpoint รับเฉพาะเมื่อ consent = granted; aggregate รายวัน ไม่เก็บ raw IP/UA
- rate limit + bot filter พื้นฐาน; retention config

### Task B7 — `oidc` `[S][TDD]`
- authorization code + PKCE, state/nonce, discovery ผ่าน outbound client
- link identity กับ account ที่มีอยู่ด้วย verified email หรือ admin link เท่านั้น (ไม่ auto-create
  ถ้า registration ปิด); MFA policy ของ account ยังบังคับ

### Task B8 — `jwt` `[S][TDD]`
- ตาม D1: token exchange จาก session หรือ api key → access token อายุสั้น (≤15 นาที)
- EdDSA/ES256, `kid` rotation, JWKS endpoint; ไม่มี refresh token ใน starter

## 9. Phase C — Infrastructure providers

### Task C1 — `platform/redis` client + health `[S][TDD]`
- ใช้ `REDIS_*` ที่มีใน config แล้ว; health เป็น critical เฉพาะเมื่อ session เลือก redis
  (แก้ไข 2026-12-31 เดิมคือ driver ใดก็ได้; cache และ rate limit มีทางสำรอง)

### Task C2 — Redis cache adapter `[P][TDD]`
- implement `cache.Cache` เดิม รวม tag invalidation; contract test ชุดเดียวกับ memory adapter

### Task C3 — Redis rate limiter `[P][TDD]`
- แยก `Limiter` interface จาก `ratelimit/limiter.go` ถ้ายังไม่มี แล้วทำ sliding-window adapter

### Task C4 — Redis session store `[P][TDD]`
- implement identity session ports; Redis หาย = forced logout เท่านั้น (design §17)

### Task C5 — S3 adapter verification `[S][QA]`
- adapter มีแล้ว: เพิ่ม integration test กับ MinIO container (upload/finalize/private read/delete)

## 10. Phase D — Production hardening

### Task D1 — Prometheus metrics บน internal listener `[S][TDD]`
- requests, errors, latency histogram, DB pool, auth failures, job queue depth, cache hit
- label ห้ามมี user id/path ดิบ (ใช้ route template); test ว่า public port ไม่มี `/metrics`

### Task D2 — Alert rules + runbook `[P][CFG]`
- `api/deploy/infra-stack/alerts.yml` และ `docs/operations/alerts.md`

### Task D3 — Migration-fail gate `[S][QA]`
- compose test: migration ที่ fail ต้องหยุด rollout และ API เวอร์ชันเก่ายัง healthy

### Task D4 — Container hardening verification `[S][QA]`
- test ว่า compose ของทั้ง 3 child เป็น non-root, `read_only`, `cap_drop: [ALL]`,
  `no-new-privileges` (มีบางส่วนแล้ว ต้องพิสูจน์ครบทุก service)

### Task D5 — Restore drill `[S][QA]`
- ต่อจาก `docs/operations/backup-restore.md`: dump → restore ลง DB ว่าง → ตรวจ row count +
  login + public page; บันทึก observed evidence ลงเอกสารพร้อมวันที่

## 11. Phase E — Admin และ Site

### Task E1 — `[GEN]` regenerate OpenAPI clients + contract lock ทั้ง Admin/Site
### Task E2 — Admin views ต่อ module `[P][TDD]`
- api-keys, webhooks (รวม delivery log), feature-flags, import-export (dry-run report),
  analytics dashboard, search admin; ทุก view มี loading/empty/error/success/forbidden
- แสดงเฉพาะเมื่อ module เปิดและผู้ใช้มี permission
### Task E3 — Admin login ปุ่ม OIDC ตาม `OIDC_PROVIDERS` `[P][TDD]`
### Task E4 — Site consent banner + analytics beacon `[P][TDD]`
### Task E5 — Site search page ต่อ locale (`noindex` สำหรับหน้าผลลัพธ์) `[P][TDD]`
### Task E6 — Site public flags loader `[P][TDD]`

## 12. Phase F — Integration และ exit

### Task F1 — Compose profile `full` `[S][CFG]`
- `compose.dev.yml` profile เสริมที่มี Redis + MinIO + Keycloak; profile default ไม่เปลี่ยน
### Task F2 — Database matrix (PostgreSQL + MariaDB) สำหรับ migrations ใหม่ทั้งหมด `[S][QA]`
### Task F3 — Module matrix: core อย่างเดียว + เปิดทีละ module + เปิดทั้งหมด `[S][QA]`
### Task F4 — Security regression: SSRF, key leakage in logs, webhook signature, OIDC state replay `[S][QA]`
### Task F5 — Structural verification + release pin ใน parent `[S]`
### Task F6 — อัปเดต CHANGELOG ทุก repo และ README ส่วน optional modules `[S][CFG]`

## 13. Dependency order และการแบ่งส่ง

```text
A1 → A2 → (A4, A5 ขนาน)
M4a: B1 api_keys, B2 feature_flags, C1–C4 Redis, D1 metrics, E1–E2 (เฉพาะ module ชุดนี้)
M4b: A3 outbox, B3 webhooks, B4 search, B5 import_export, B6 analytics, E4–E6
M4c: B7 oidc, B8 jwt, E3, C5, D2–D5
F1–F6 รันท้ายแต่ละชุด (F3 module matrix ต้องผ่านก่อนปิดทุกชุด)
```

แต่ละชุดปิดงานได้แยกกัน: test ผ่าน, pin release ใน parent, ไม่มี module ครึ่งๆ กลางๆ
(module ใดยังไม่ครบ ห้ามมีใน registry)

## 14. Definition of Done / exit gate

- [ ] ทุก optional module ที่ลงทะเบียนมี migrations (2 dialect), permissions, API,
      Admin views, tests และผ่าน disable-behavior contract test (A2)
- [ ] ปิดทุก optional module แล้ว `compose.dev.yml` default รันได้โดยไม่ต้องมี Redis/MinIO
- [ ] structural guard: core ไม่ import optional module
- [ ] ไม่มี feature ใดต้องมี mail provider จริงจึงจะใช้งานได้; `MAIL_DRIVER=local` ยังเป็น default
- [ ] production containers non-root/read-only/drop-capabilities ทุก service
- [ ] migration fail หยุด rollout และ release เก่ายัง healthy
- [ ] restore drill มี observed evidence
- [ ] metrics ไม่ public และ logs ไม่มี secret/high-cardinality identifier

## 15. Risks และ mitigations

| Risk | Mitigation |
|---|---|
| scope ใหญ่ ส่งช้า | แบ่ง M4a/b/c; แต่ละชุดปิดงานได้เอง |
| optional module รั่วเข้า core | A4 structural guard + F3 module matrix |
| fork ต้องแบกของไม่ใช้ | ปิด default + doc วิธีลบ module (A4) |
| webhooks/OIDC ถูกใช้ทำ SSRF | A5 outbound client เป็นทางเดียวที่ออก network |
| FULLTEXT ของ MariaDB กับ PostgreSQL ให้ผลต่างกัน | test ระดับ contract (มี/ไม่มีผล, locale, published only) ไม่เทียบ ranking |
| Redis หายระหว่างใช้งาน | session = forced logout, cache = miss, rate limit = fallback memory พร้อม alert |

## 16. Approval gate

เริ่ม Phase A ได้เมื่อ: ผู้ใช้อนุมัติเอกสารนี้, ตอบ D1–D5 ใน §5.4 และ §3 preconditions ผ่าน
การอนุมัติไม่รวมการ tag, push release หรือ deploy

## 17. สถานะงานและงานค้าง (handoff — อัปเดต 2026-12-31)

### สถานะล่าสุด (2026-12-31) — ทำต่อจากตรงนี้

ผู้ใช้สั่งให้ทำ M4 ที่เหลือทั้งหมดตามลำดับ ทุก repo อยู่บน `main` ไม่มี branch ค้าง
(api `5de043d`, admin `939052c`, site `01966f2`) **M4 ปิดแล้ว 2027-01-01 — เตรียมออก 0.2.0**

| งาน | สถานะ |
|---|---|
| แก้ช่องโหว่ dependency | ✅ เสร็จ — เหลือ moderate 3 รายการใน dev dependency ของ admin (`js-beautify` → `glob`/`minimatch`) รอต้นทางแก้ |
| B1 `api_keys`, B2 `feature_flags` | ✅ เสร็จ |
| ช่องโหว่ของ Go 1.26.10 (`govulncheck`) | ✅ แก้แล้วด้วย Go 1.26.12 และ `golang.org/x/net` 0.64.0 (api `428f2d7`) |
| C1 Redis client + health | ✅ เสร็จ (api `6e65a45`) |
| C2 Redis cache (`CACHE_STORE`) | ✅ เสร็จ (api `887bb5f`) — ดูข้อจำกัดด้านล่าง |
| C3 Redis rate limit (`RATE_LIMIT_STORE`) | ✅ เสร็จ (api `8893407`) |
| C4 Redis session (`SESSION_STORE`) | ✅ เสร็จ (api `2a12a0b`) |
| D1 metrics (`METRICS_LISTEN`) | ✅ เสร็จ (api `ed8ee21`) |
| F1–F6 ของ M4a | ✅ เสร็จ (api `4e55727`) — CI job `postgres-full` ผ่านกับ Redis จริงแล้ว **ปิด M4a** |
| A3 outbox (งานแรกของ M4b) | ✅ เสร็จ (api `d795302`) — ดูหมายเหตุ A3 ด้านล่าง |
| B3 webhooks + หน้า Admin | ✅ เสร็จ (api `c4a8511`) — ดูหมายเหตุ B3 ด้านล่าง |
| B4 search + หน้า Admin | ✅ เสร็จ (api `dd413bb`) — ดูหมายเหตุ B4 ด้านล่าง |
| E5 หน้าค้นหาบน Site | ✅ เสร็จ (site `92d2581`) — `/{locale}/search/` เป็น `noindex`; เมนูและหน้านี้มีเฉพาะเมื่อ API เปิด `search` |
| บล็อกครบทุกแบบ + รูป, ประวัติเนื้อหา, เพิ่มภาษา | ✅ เสร็จ (api `a89bb37`, `494c705`, `9e19034`) |
| B5 import_export, B6 analytics, E4 consent, E6 flags | ✅ เสร็จ (api `0d1eb85`, `6a38d7b`, site `0be0d26`) **ปิด M4b** |
| B7 oidc, B8 jwt, E3 | ✅ เสร็จ (api `1c71cda`, admin `9c8aa5d`) — ยังไม่ได้ลองกับ Google/Keycloak จริง |
| C5 S3 | ✅ เสร็จ (api `990dc71`) — ใช้ `rclone serve s3` แทน MinIO เพราะ image ของ MinIO ดาวน์โหลดแบบสาธารณะไม่ได้แล้ว |
| D2 alert | ✅ เสร็จ — `docs/operations/alerts.md`; ยังไม่ได้ต่อ Prometheus จริง |
| D3 migration-fail gate, D4 container | ✅ เขียนแล้ว — ซ้อม D3 ในเครื่องผ่านทั้งสอง database; ขั้นที่ใช้ Docker ยังไม่เคยรัน รอ CI |
| D5 restore drill | ✅ เสร็จ — `docs/operations/backup-restore.md` |
| F1–F6 ปิด M4 | ✅ เทสต์ฐานข้อมูล 9 แพ็กเกจผ่านทั้ง PostgreSQL 16.14 และ MariaDB 10.11.16; เปิด API+Admin+Site จริงเดินทุกหน้าแล้ว (พบและแก้ 3 หน้าที่ใช้ไม่ได้, api `92e5629`) |

**เริ่มบนอีกเครื่อง**

1. `git pull` แล้ว `git submodule update --init` จากนั้น `git switch main` และ `git pull` ใน api, admin, site
2. `node -v` ต้อง ≥ 24.22.3
3. เช็ก `git config user.email` ทั้ง 4 repo ให้เป็นบัญชีของ repo นี้ก่อน commit

**สิ่งที่รู้แล้วสำหรับ Redis**

- C1 (เสร็จ): `internal/platform/redis` ถือ connection กลาง สร้างใน `internal/app/dependencies_redis.go`; เทสต์ใช้ `miniredis`
  และ CI job `postgres-full` ทดสอบกับ Redis server จริง
- `redisProbe(client, false)` ใน `runtime_public.go`: ส่ง `true` เมื่อมี driver ที่ทำงานไม่ได้ถ้าไม่มี Redis ผู้ใช้ตัดสินใจแล้ว
  (2026-12-31): critical เฉพาะ session (C4) ส่วน cache และ rate limit (C2/C3) ไม่ critical เพราะมีทางสำรองตาม §15
- C2 (เสร็จ): `internal/platform/cache/redis.go` เลือกใน `internal/app/dependencies_cache.go`; เทสต์สัญญาชุดเดียวกับ memory อยู่ใน `contract_test.go`
- **ข้อจำกัดของ C2:** API ล้าง cache หลังแก้ข้อมูล แต่ยังไม่มี endpoint ใดอ่านหรือเขียน cache นี้ (เป็นมาตั้งแต่ M3; cache ที่ใช้จริงอยู่ใน `site/src/cms/`)
  metric "cache hit" ของ D1 จะเป็นศูนย์จนกว่าจะต่อเข้ากับ public endpoint; ตอนต่อต้องใช้ locale id แบบตัวพิมพ์เล็กเป็น key
  เพราะ event ของเมนูและ redirect ส่ง locale id ตามที่ client ส่งมา
- key ของ Redis ทุกตัวต้องสร้างด้วย `client.Key(...)` (ขึ้นต้นด้วย `APP_NAME`) เพราะหลายโปรเจกต์อาจใช้ Redis เดียวกัน
- `deploy/infra-stack`: เปิด Redis ได้จาก `.env` แล้ว (ปิดเป็นค่าเริ่มต้น) รวม `SESSION_STORE`
- C3 (เสร็จ): `internal/platform/ratelimit/redis.go` + `fallback.go` เลือกใน `internal/app/dependencies_rate_limit.go`; key ของ client
  มาจาก `AUTH_ATTEMPT_FINGERPRINT_KEY` ทุก instance จึงต้องใช้ค่านี้ตรงกัน; ตอน Redis ล่มแต่ละ instance นับเองและลองต่อใหม่ทุก 5 วินาที
- C4 (เสร็จ): `internal/modules/identity/adapters/redis` เลือกใน `internal/app/dependencies_session.go`; โค้ดที่แก้ session ใน transaction
  ต้องใช้ `ports.SessionWriter` ห้ามแก้ตาราง `sessions` ตรงๆ (มีเทสต์กัน) การตัดสิทธิ์ผู้ใช้อาศัย `users.authorization_version` ในฐานข้อมูล
  จึงไม่ขึ้นกับ Redis; เทสต์สัญญาฝั่งฐานข้อมูลรันเมื่อ `RUN_DATABASE_INTEGRATION_TESTS=1` (ผ่านทั้ง MariaDB และ PostgreSQL)
- D1 (เสร็จ): ตัวนับอยู่ใน `internal/platform/telemetry/metrics.go`, listener อยู่ใน `internal/platform/httpserver/metrics_listener.go`,
  การต่อสายอยู่ใน `internal/app/dependencies_metrics.go`; listener ไม่มีล็อกอิน จึงห้ามเปิดออกสาธารณะ
  บน InfraStack ต้องตั้ง `METRICS_LISTEN=0.0.0.0:9090` และเพิ่ม target `<project>:9090` ใน `monitoring/prometheus.yml` ของ infra-stack เอง
  (ยังไม่ได้ทำ และยังไม่ได้ทดสอบกับ Prometheus จริง) ยังไม่มี metric ของ upload ตาม design §15.2
- F1: profile `full` มีเฉพาะ Redis; MinIO และ Keycloak ย้ายไปเพิ่มพร้อม C5/B7 เพราะยังไม่มีโค้ดที่ใช้ CI job `postgres-full`
  ทดสอบกับ Redis จริง (เครื่อง dev ไม่มี Docker)
- F2/F3 (2026-12-31): เทสต์ฐานข้อมูลทั้ง 8 แพ็กเกจผ่านบน PostgreSQL 16.14 และ MariaDB 10.11.16 ไม่มีตัวที่ถูกข้าม
  รวม session contract และ `TestModuleMatrixRunsTheRealAPI`; เพิ่มโมดูลใหม่แล้วเทสต์นี้ครอบคลุมเอง แต่ต้องเติมชื่อใน `.env.full.example`
- F4 (2026-12-31): เรียก API จริงแล้วไม่พบ API key, รหัสผ่าน, cookie หรืออีเมลใน log/metrics; พบและแก้ log ของ SQL (api `d1939c5`)
  SSRF มีเทสต์ใน `internal/platform/outbound`; webhook signature และ OIDC state replay ทดสอบพร้อม B3/B7
- A3 (เสร็จ): สัญญาอยู่ใน `internal/platform/events`, การเก็บและส่งอยู่ใน module operations, งานเบื้องหลังรันใน process ของ API
  ทุก 5 วินาที (`internal/app/background_jobs.go`); ผู้รับ event ใหม่ส่งเข้า `eventOutbox.dispatcher` ใน `runtime_public.go`
  ตอนนี้ยังไม่มีผู้รับ event จึงถูกทำเครื่องหมายว่าส่งแล้วและลบหลัง 7 วัน; `account.created` มาจาก bootstrap เท่านั้น
  และยังไม่มี `account.disabled` เพราะระบบยังปิด account ไม่ได้
- ตั้งเวลาเอาลง (เสร็จ, api `01e5496`): ตารางเวลามีช่อง `phase` (`publish` → `unpublish`) การเอาลงลองใหม่จนสำเร็จ; ลองใหม่แล้วเวลาที่ผู้ใช้ตั้งไม่เปลี่ยน
- B3 webhooks: ลายเซ็นตาม Standard Webhooks; ส่งจริงผ่าน `platform/outbound` ไม่ตาม redirect; ลองใหม่ 10 ครั้งใน ~8.5 ชั่วโมง;
  ยอมแพ้ 5 รายการติดกัน → ปิดเอง; secret เข้ารหัสด้วย `WEBHOOK_ENCRYPTION_KEYS_B64` (ต้องตั้งเฉพาะเมื่อเปิด module);
  งานส่งมี loop แยก ปลายทางช้าไม่ทำให้การตั้งเวลาเผยแพร่ช้า; `account.disabled` ยังไม่มีเพราะยังไม่มีต้นทางของ event
- B4 search: **ไม่ใช้** `tsvector`/`FULLTEXT` ตาม D2 เพราะแยกคำไทยไม่ได้ (ผู้ใช้อนุมัติ) — ตัดข้อความเป็นชิ้น 2 ตัวอักษรในตาราง
  `search_grams` แล้วตรวจซ้ำด้วยข้อความจริง ผลเหมือนกันทุก database; สถานะเผยแพร่อ่านจากเนื้อหาจริงทุกครั้ง ไม่เชื่อดัชนี;
  subscribe event + งานไล่เก็บเบื้องหลัง (ของเดิม ฉบับร่าง และ rebuild); ไม่ทำ `SEARCH_DRIVER` เพราะมี adapter เดียว (เปลี่ยนได้ที่ port `SearchIndex`);
  manifest route ใช้ permission ของ module ที่ประกาศพึ่งพาได้แล้ว
- ประวัติเนื้อหา (เสร็จ, api `494c705`): ทุกการบันทึกสร้าง revision; rollback ได้ฉบับร่างเสมอ จึงไม่ต้องใช้สิทธิ์ publish
- เทสต์ทุกตัวที่ใช้ `cmsClient` ตรวจคำตอบกับ OpenAPI เอง (`internal/app/contract_check_test.go`); endpoint ใหม่ต้องมีในสัญญาก่อน
- profile `full` ไม่มี S3 และ Keycloak: S3 ทดสอบใน `api/.github/workflows/storage.yml`; provider ของ OIDC ต้องอยู่บน HTTPS สาธารณะ
- ใช้ Redis เครื่องเดียว ไม่ใช่ cluster และ eviction ต้องเป็น `noeviction` หรือ `volatile-*` (InfraStack ใช้ `volatile-lru`)
- ค่าเริ่มต้นต้องเป็น database/memory เหมือนเดิม โปรเจกต์ที่ไม่ใช้ Redis ไม่ต้องติดตั้งเพิ่ม

**ข้อควรจำ**

- CI ไม่ได้รันเทสต์ฐานข้อมูล หลังเพิ่ม module ให้รันเองทั้ง PostgreSQL และ MariaDB: `internal/app`,
  `internal/modules/operations/adapters/gorm`, `tests/migrations` และ repository ของ module นั้น
- contract lock ของ admin/site ชี้ commit ของ api ดังนั้น push ตามลำดับ api → admin → site → parent
- หน้า `/feature-flags` ใน Admin ผ่านเทสต์แล้ว แต่ยังไม่ได้เปิดดูในเบราว์เซอร์จริง

> **2026-12-22:** B1 `api_keys` เสร็จใน `main` แล้ว (api `c8f6026`, admin `c0a8ec2`) — หัวข้อ "งานค้าง — B1"
> ด้านล่างเก็บไว้เป็นประวัติ Branch ร่างแรก `wip/api-keys` และ `feat/m4-optional-modules`
> (ทั้งคู่ชี้ `e053961`) เลิกใช้แล้ว B2 `feature_flags` เสร็จ 2026-12-30

> ส่วนที่เหลือของ §17 ด้านล่างเป็นบันทึกเดิมก่อน 2026-12-30 ถ้าขัดกันให้ยึด "สถานะล่าสุด"

### Branch และ release

- 2026-12-04: งานที่เสร็จ (A1, A2, A4, A5 + bootstrap fix) เข้า `main` และออก `v0.1.0` แล้ว
  (parent tag `suite-v0.1.0`, ดู `CHANGELOG.md`) — งาน M4 ต่อจากนี้เปิด PR เข้า `main` ทีละ module
- โครง api_keys ที่ทำไว้ (`d55e4d2`, `e053961`) อยู่ใน api branch `wip/api-keys` — ไม่อยู่ใน `main`

### เสร็จแล้ว

| งาน | api commit | หมายเหตุ |
|---|---|---|
| A1 `MODULES_ENABLED` | `45e9009` | migrate ใช้ค่าเดียวกัน; เปลี่ยนค่าแล้วไม่ migrate → API ไม่ start |
| A2 route gate + disable contract test | `45e9009` | ซ่อนได้เฉพาะ route ที่ประกาศใน manifest |
| A4 import guard + `docs/operations/optional-modules.md` | `45e9009` | |
| A5 `platform/outbound` (SSRF-safe client) | `f866e8a` | |
| fix: bootstrap กับ optional module ที่ปิดอยู่ | `466ecc6` | ก่อนแก้ deploy ครั้งแรกสร้างผู้ดูแลไม่ได้ |
| test: แก้ reconcile test ที่ fail บน `main` + ไม่ผูก test กับ api_keys | `7f5e935` | |
| `.gitattributes` ใน api (LF) | `58802bd` | release checksum บน Windows ตรงแล้ว |
| B1 โครง module + migrations 3 dialect + domain | `d55e4d2` | branch `wip/api-keys` |
| B1 gorm repository + integration test | `e053961` | branch `wip/api-keys`; ผ่าน PostgreSQL และ MariaDB |

A3 (transactional outbox) ย้ายไปต้น M4b แล้ว (ดู §5.3)

### งานค้าง — B1 `api_keys` ฝั่ง API (เลื่อนออกไป — 2026-12-04)

> ผู้ใช้ตัดสินใจข้าม api_keys ไปก่อน เพราะโปรเจกต์ที่จะใช้ starter ยังไม่มีระบบอื่นมาเรียก API
> งานที่ทำแล้ว (`d55e4d2`, `e053961`) เก็บไว้ใน branch ทำต่อจากข้อ 1 ด้านล่างได้เมื่อต้องการ
> ตอนจะ merge branch เข้า `main` ต้องเลือกว่าจะเอาโครง api_keys เข้าไปด้วย (ปิดไว้เป็นค่าเริ่มต้น)
> หรือถอดออก — ห้าม merge module ที่ประกาศ route ไว้แต่ยังไม่มี handler โดยไม่ตัดสินใจเรื่องนี้ก่อน
> งานถัดไปเมื่อสั่งให้ทำต่อคือ B2 `feature_flags`

1. **Use cases** `api/internal/modules/api_keys/application/`
   - create: scope ⊆ effective permissions ของผู้สร้าง (ใช้ authorization evaluate), prefix 8 ตัว
     `[a-z0-9]` สุ่มใหม่เมื่อชน `ports.ErrPrefixTaken`, secret จาก `platform/crypto.TokenCodec`
     (key = `SESSION_TOKEN_PEPPER`, domain `api_keys.secret.v1`), คืน token เต็มครั้งเดียว
   - list / revoke (owner-scoped), audit `api_keys.key.created` / `api_keys.key.revoked` ใน transaction เดียวกัน
   - authenticate: parse token → `FindByPrefix` → `TokenCodec.Matches` → `UsableAt` → เจ้าของยัง active
     และ authorization version ปัจจุบัน → `TouchLastUsed`
2. **Core extension points** `api/internal/platform/middleware/` (ห้าม import api_keys)
   - setter สำหรับ principal session + permission restriction ใน context
   - `RequirePermission` (authorization transport) ปฏิเสธ permission นอก restriction
   - CSRF ข้ามเฉพาะ request ที่ยืนยันด้วย bearer และไม่มี session cookie
   - bearer middleware ของ api_keys; เมื่อ module เปิด ห่อ `identity.authenticate` / `identity.csrf`
     ใน `api/internal/app` ที่เดียว
3. **HTTP + OpenAPI + wiring**: handlers `GET/POST/DELETE /api/v1/api-keys`, spec ใน `api/openapi/modules/`,
   รัน `pnpm run openapi:check` (ต้องมีทั้ง Node และ Go), `api/internal/app/dependencies_api_keys.go`,
   เพิ่ม test ว่า route ที่ลงทะเบียนจริงตรงกับ `Manifest.Routes`
4. **Admin (E2)**: หน้า api-keys ใน `admin/src/modules/api-keys/` + regenerate client (E1)

ลำดับเมื่อทำต่อ (ตาม §13 โดยข้าม B1): B2 `feature_flags`, C1–C4 Redis, D1 metrics → ปิด M4a
(api_keys ไม่เป็นเงื่อนไขปิด M4a อีกต่อไป)

### วิธีรันเทสต์ (เครื่องที่ไม่มี Go/Docker ใช้ได้)

- unit: `go vet ./... && go test ./...` ใน `api/` (Go 1.26.12 หรือ container `golang:1.26.12`)
- ส่งโค้ดไปเครื่องอื่นด้วย `git diff` จาก merge-base กับ `origin/main` — อย่า copy working tree จาก
  Windows ตรงๆ เพราะ CRLF ทำให้ test ของ shell script และ deploy template fail
- DB integration: `bash scripts/test-db.sh --profile <postgres|mariadb> --package <pkg>` โดยตั้ง
  `COMPOSE_PROJECT_NAME` แยก และ **ลบ volume (`docker compose ... down -v`) ก่อนทุก package**
  — runner ไม่ลบ volume เอง และการรัน `./...` ใน database เดียวทำให้ test ปนกัน (fail แม้บน `main`)
- test ที่เคย fail อยู่ก่อน (module reconcile, release checksum บน Windows) แก้แล้วใน `v0.1.0`
- gofmt แจ้งเตือน `api/internal/app/routes_identity_profile_test.go` อยู่แล้วบน `main`
