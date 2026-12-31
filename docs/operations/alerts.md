# Alerts

กฎแจ้งเตือนอยู่ใน [`api/deploy/infra-stack/alerts.yml`](../../api/deploy/infra-stack/alerts.yml)
ค่าเริ่มต้นยังไม่ทำงาน เพราะ API ปิด metrics ไว้ และ Prometheus ของ InfraStack ยังไม่รู้จัก project นี้

## เปิดใช้บน InfraStack

1. ใน `.env` ของ project api ตั้ง `METRICS_LISTEN=0.0.0.0:9090` แล้ว deploy
   (port นี้ไม่มี login — ห้ามเพิ่ม `ports:` หรือ route ของ Traefik ให้)
2. ใน `monitoring/prometheus.yml` ของ InfraStack เพิ่ม `alerts.yml` ใน `rule_files` และเพิ่ม scrape job ชื่อ `cms-api`:

   ```yaml
   - job_name: cms-api
     static_configs:
       - targets: ["<ชื่อ project api>:9090"]
   ```

   Prometheus ต้องอยู่ใน network เดียวกับ API ถ้ามีหลาย project ให้ใส่หลาย target แล้วแก้กฎให้แยกตาม `instance`
3. เปิด `Status → Targets` ต้องเห็น `UP` และ `Status → Rules` ต้องเห็นกฎ 7 ข้อ

> ยังไม่เคยต่อกับ Prometheus จริง สิ่งที่ทดสอบแล้วคือ metric ทุกตัวในกฎมีอยู่ใน API (`api/tests/deploy/alerts_test.go`)

## ได้รับแจ้งแล้วทำอะไร

| Alert | ดูอะไรก่อน | ทำอะไร |
|---|---|---|
| `ApiDown` | `docker compose ps`, log ของ api | ไม่ start หลัง deploy → อ่าน error บรรทัดสุดท้าย มักเป็นค่าใน `.env` หรือยังไม่ migrate; ถอยด้วย `infra rollback <project>` |
| `ApiErrorRateHigh` | `sum by (route, status) (rate(http_requests_total{status=~"5.."}[5m]))` แล้วหา `request_id` ใน log | เริ่มหลัง deploy → rollback; ทุก route พร้อมกัน → ตรวจ database |
| `ApiSlow` | latency แยกตาม `route`, `go_sql_wait_count_total` | ช้าทุก route → ตรวจ CPU และ database; ช้า route เดียว → ดูคำสั่ง SQL ที่ช้าใน log |
| `ApiDatabasePoolFull` | `go_sql_in_use_connections`, คำสั่งที่ค้างใน database | หยุดคำสั่งที่ค้าง; เพิ่ม `DB_MAX_OPEN_CONNECTIONS` เมื่อ database รับไหวเท่านั้น |
| `ApiJobsNotRunning` | หน้า Jobs ใน Admin, log ที่มีคำว่า `background` | งานรันใน process ของ API: restart api หนึ่งครั้ง ถ้ายังไม่ลดให้อ่าน error ใน log |
| `ApiJobFailed` | หน้า Jobs ใน Admin ช่อง error | แก้ต้นเหตุแล้วสั่งลองใหม่จากหน้าเดียวกัน |
| `ApiLoginFailuresHigh` | `sum by (method) (rate(auth_failures_total[5m]))`, `rate_limit_denied_total` | ระบบล็อกบัญชีและจำกัดอัตราให้อยู่แล้ว; ถ้ามาจาก IP กลุ่มเดียวให้บล็อกที่ Cloudflare; ตรวจ audit log ว่ามีใครเข้าได้หรือไม่ |

ตัวเลขในกฎเป็นค่าเริ่มต้นสำหรับเว็บขนาดเล็ก ปรับตามการใช้งานจริงหลังดูกราฟหนึ่งถึงสองสัปดาห์
