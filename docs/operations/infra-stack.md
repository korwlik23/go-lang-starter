# ติดตั้งบน server ด้วย InfraStack

ทั้งชุด (API + Back Office + เว็บสาธารณะ) ติดตั้งด้วยคำสั่งเดียวของ
[InfraStack](https://github.com/korwlik23/infra-stack) — ไม่ต้องคัดลอกไฟล์เอง

```bash
infra new shop cms-go      # สร้าง shop-api / shop-admin / shop-site + ต่อ URL ข้ามกันให้
# เพิ่ม DNS 3 record (Cloudflare, Proxied) ตามที่คำสั่งบอก:
#   shop-api.<โดเมน>  shop-admin.<โดเมน>  shop.<โดเมน>
infra deploy shop          # ทีละตัว api → admin → site · ครั้งแรกตอบ y ตอนถาม seed
infra env shop-api         # ดู BOOTSTRAP_EMAIL / BOOTSTRAP_PASSWORD → login หลังบ้านแล้วเปลี่ยนรหัสทันที
```

คู่มือเต็ม (ขั้นตอน, แก้ปัญหา): InfraStack `docs/32-starters.md`

## แม่แบบ deploy อยู่ใน repo ลูก

แต่ละ repo มีโฟลเดอร์ `deploy/infra-stack/` ของตัวเอง — `infra new` clone repo แล้วใช้ไฟล์นั้น

| Repo | ชื่อใน InfraStack | อ่านต่อ |
|---|---|---|
| `api` | `cms-api-go` | `api/deploy/infra-stack/README.md` — runtime / owner database user, bootstrap, volume |
| `admin` | `cms-admin` | `admin/deploy/infra-stack/README.md` |
| `site` | `cms-site` | `site/deploy/infra-stack/README.md` |

แก้แม่แบบ deploy ที่ repo ลูก (มี test ใน `tests/deploy` ของ api และ `tests/container` ของ admin/site)
แล้ว pin submodule ที่ parent ตามปกติ

## Release

release manifest (`releases/suite-v<version>.yaml`) ยังบันทึก child commit, SemVer, image digest และ
contract checksum ที่ผ่านการตรวจร่วมกันเหมือนเดิม ([release-manifest.md](../contracts/release-manifest.md)) —
แต่**ไม่ผูกกับ revision ของ InfraStack** แล้ว และไม่มี deploy wrapper ใน parent:
InfraStack build จาก source ที่ clone มา (`infra deploy`) ส่วน rollback ใช้ `infra rollback <project>`
