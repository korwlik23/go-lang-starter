# Optional modules

Optional module คือ feature ที่ starter มีให้ แต่ **ปิดเป็นค่า default** เพื่อให้ project ที่ copy
starter ไปไม่ต้องแบกสิ่งที่ไม่ได้ใช้ (แผน: `docs/specs/2026-12-03-go-lang-starter-milestone-4-plan.md`)

## เปิด / ปิด

ตั้งใน `.env` ของ api แล้วรัน migrate ใหม่ (deploy ผ่าน InfraStack รัน migrate ให้ทุกครั้งอยู่แล้ว)

```dotenv
MODULES_ENABLED=analytics,api_keys,feature_flags,import_export,jwt,oidc,search,webhooks   # ว่าง = ปิดทั้งหมด
```

| โมดูล | ทำอะไร | ต้องตั้งเพิ่ม |
|---|---|---|
| `analytics` | นับการเปิดหน้าเว็บรายวัน หลังผู้ชมกดยินยอม | ไม่มี (`ANALYTICS_RETENTION_DAYS` ค่าเริ่มต้น 400) |
| `api_keys` | API key สำหรับสคริปต์และระบบอื่น | ไม่มี |
| `feature_flags` | เปิด/ปิดฟีเจอร์และทยอยปล่อย | ไม่มี |
| `import_export` | ย้ายเนื้อหาและการตั้งค่าระหว่างระบบ | ไม่มี |
| `jwt` | access token 15 นาที สำหรับแอปมือถือหรือสคริปต์ | `JWT_SIGNING_KEYS_B64` |
| `oidc` | เข้าสู่ระบบด้วย Google หรือผู้ให้บริการ OpenID Connect อื่น | `OIDC_*` |
| `search` | ค้นหาเนื้อหาภาษาไทยและอังกฤษ | ไม่มี; แบบสาธารณะทำงานเมื่อตั้ง `PUBLIC_ACCOUNT_ID` |
| `webhooks` | แจ้งระบบอื่นเมื่อเนื้อหาเปลี่ยน | `WEBHOOK_ENCRYPTION_KEYS_B64` |

กุญแจสร้างด้วย `openssl rand -base64 32` แล้วใส่เป็น `1:<ผลลัพธ์>` แต่ละตัวต้องไม่ซ้ำกัน ไม่ตั้ง → API ไม่ start
รายละเอียดของแต่ละโมดูลอยู่ใน `api/README.md`

- Site แสดงหน้าค้นหา แถบขอความยินยอม และ flag เองภายใน 1 นาทีหลังเปิด
- ระบบที่ติดตั้งไปแล้ว: role เดิม**ไม่ได้รับ**สิทธิ์ของโมดูลใหม่เอง ให้เพิ่มที่หน้า Roles
- `oidc` ไม่สร้างบัญชีให้ คนที่จะเข้าต้องมีบัญชีอีเมลเดียวกันอยู่ก่อน

- ใส่ได้เฉพาะ optional module; ใส่ชื่อที่ไม่รู้จักหรือ core/default module → API ไม่ start และบอกชื่อที่ผิด
- module ที่พึ่ง optional module อื่นต้องใส่ตัวที่พึ่งด้วย — ระบบไม่เปิดให้เองแบบเงียบๆ
- เปลี่ยนค่าแล้วยังไม่ได้รัน migrate → API ไม่ start (`module_projection` ไม่ตรงกับ database)
- ปิด module: ข้อมูลและตารางยังอยู่ เปิดกลับมาใช้ได้ทันที

เมื่อ module ปิด:

| ส่วน | ผล |
|---|---|
| API route ที่ประกาศใน manifest | `404 not_found` ก่อนถึง handler หรือ auth |
| permission | ไม่ active, grant ไม่ได้ |
| job / health check | ไม่ทำงาน / ไม่ถูกนับ |
| Admin | ไม่แสดงเมนูและหน้า (อ่านจาก effective permissions) |

## กติกาเวลาเพิ่ม optional module

1. โฟลเดอร์ `api/internal/modules/<id>/` ชื่อโฟลเดอร์ตรงกับ `Manifest.ID`
2. `Manifest` ใช้ `Tier: modular.TierOptional` และ `Disableable: true`
3. **ประกาศทุก route ใน `Manifest.Routes`** — route gate ซ่อนได้เฉพาะ route ที่ประกาศไว้
4. migrations ครบ postgres / mariadb / mysql และรันเสมอแม้ module ปิด
5. ลงทะเบียนใน `api/internal/app/modules.go` และ wiring ใน `api/internal/app/dependencies_<id>.go`
6. core, default module และ `internal/platform` **ห้าม import** optional module
   (`TestCoreAndPlatformNeverImportOptionalModules` ตรวจให้)
7. `TestOptionalModulesHonourTheDisableContract` ตรวจทุก optional module อัตโนมัติ: ปิดเป็นค่า default,
   ปิดแล้วไม่มี route/job/health และ permission ไม่ active, เปิดแล้ว route ถึง handler

## ลบ module ออกจาก project ที่ fork ไป

1. ลบ `api/internal/modules/<id>/` และ `api/internal/app/dependencies_<id>.go`
2. ลบบรรทัดของ module ใน `api/internal/app/modules.go` และจุดที่ wiring route
3. ลบ `admin/src/modules/<id>/` และ route ของ module ใน Admin (ถ้ามี)
4. รัน test ทั้งหมด — core ต้อง compile ได้โดยไม่ต้องแก้ไฟล์อื่น

ตารางที่ module เคยสร้างใน database เดิมไม่ถูกลบอัตโนมัติ ให้ลบเองถ้าต้องการ
