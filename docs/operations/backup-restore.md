# Backup และ restore

## ต้องเก็บอะไรบ้าง

| สิ่งที่เก็บ | ถ้าไม่มี |
|---|---|
| database | ทุกอย่างหาย |
| ไฟล์สื่อ: volume `data` หรือ bucket ของ S3 | หน้าเว็บอยู่ แต่รูปหาย — dump ของ database ไม่มีไฟล์รวมอยู่ |
| `.env` ของ api | กุญแจใน `*_KEYS_B64` หาย → MFA ที่ตั้งไว้และ secret ของ webhook ถอดรหัสไม่ได้; pepper เปลี่ยน → ทุกคนต้อง login ใหม่ |

เก็บ `.env` แยกที่จาก dump และห้าม commit

## บน InfraStack

`infra deploy` dump database ให้ก่อน migrate ทุกครั้ง และหยุดถ้า dump ล้ม ย้อนด้วย `infra restore db <project>`

## ทำเอง

```bash
# PostgreSQL
pg_dump -Fc --no-owner --no-privileges -f starter.dump <database>
pg_restore --no-owner --exit-on-error -d <database ว่าง> starter.dump

# MariaDB / MySQL
mariadb-dump --single-transaction --routines --events --result-file=starter.sql <database>
mariadb <database ว่าง> < starter.sql
```

ตรวจว่าไฟล์ไม่เสียระหว่างย้ายที่ด้วย manifest (เก็บ dialect, เวลา และ SHA-256):

```bash
cd api
go run ./cmd/backup manifest -artifact ./starter.dump -output ./starter.manifest.json -dialect postgres
go run ./cmd/backup verify -manifest ./starter.manifest.json
```

## ซ้อมกู้

ทำอย่างน้อยทุกไตรมาส และหลังเปลี่ยนวิธี backup **กู้ลง database ใหม่ที่ว่างเสมอ ห้ามกู้ทับของจริง**

1. restore ลง database ว่าง คำสั่งต้องจบด้วย exit 0
2. เทียบจำนวนแถวทุกตารางกับต้นทาง
3. รัน migrate ด้วย `MODULES_ENABLED` ชุดเดียวกับต้นทาง ต้องสำเร็จและจำนวนแถวไม่เปลี่ยน
4. เปิด API กับ database ที่กู้: `/readyz` เป็น 200, login ได้, หน้าสาธารณะเป็น 200
5. จดผลลงตารางด้านล่าง แล้วลบ dump

| วันที่ | database | ผล |
|---|---|---|
| 2027-01-01 | PostgreSQL 16.14 | ✅ 70 ตาราง 438 แถวตรงกัน, dump + restore 2 วินาที, migrate ซ้ำไม่เปลี่ยนข้อมูล, login และหน้าสาธารณะใช้ได้ |
| 2027-01-01 | MariaDB 10.11.16 | ✅ ผลเดียวกัน |

ซ้อมในเครื่อง dev ด้วยข้อมูล seed และเปิดโมดูลเสริมทุกตัว ยังไม่ได้ซ้อมกับข้อมูลจริง, ไฟล์สื่อ หรือบน VPS

## migration ล้มระหว่าง deploy

ซ้อมวันเดียวกันทั้งสอง database: migration ล้ม → คำสั่งจบด้วย exit 1, เวอร์ชันใหม่ไม่ยอม start,
เวอร์ชันเก่ายังตอบ `/readyz`, login และหน้าสาธารณะตามปกติ แก้ต้นเหตุแล้วรัน migrate ซ้ำได้
CI ตรวจเรื่องนี้ทุกครั้งด้วย `scripts/ci/check-failed-migration.sh`
