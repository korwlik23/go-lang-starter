# AGENTS.md

<!-- security-baseline:2026-10-31 start -->
## 🔒 Security baseline — อัปเดต version ก่อนพัฒนาต่อหรือ deploy (ตรวจเมื่อ 2026-10-31)

ก่อนแก้โค้ด เพิ่มฟีเจอร์ หรือ deploy โปรเจกต์นี้ **ต้องยกเวอร์ชันขึ้นอย่างน้อยตามตารางก่อน** แล้วรันเทสต์ให้ผ่าน
ถ้ากลับมาทำหลังวันที่ด้านบนนาน ให้เช็ค advisory ล่าสุดอีกครั้ง — ตารางนี้คือขั้นต่ำ ณ วันตรวจเท่านั้น

**ที่พบในโปรเจกต์นี้ตอนตรวจ:**
- ✅ 2026-11-25: Node ใน Docker/CI/engines ของทุก repo ยกเป็น `24.22.3` แล้ว (branch `security/node-24.22.3`) — เครื่อง dev ต้องเป็น ≥ 24.22.3 ด้วย
- ✅ 2026-11-25: `site/` ยก astro 7.4.7 / @astrojs/node 11.1.12 / sharp 0.35.5, `admin/` ยก vue 3.5.42 / vite 8.1.6 — `pnpm audit --prod` ไม่มี advisory ค้าง (branch `security/deps-audit`)

| ตัว | ขั้นต่ำ | เหตุผล |
|-----|---------|--------|
| Node.js (เครื่อง dev + Docker image) | **24.22.1** (หรือ 22.23.4 / 26.12.1) | CVE-2026-111497 Brotli decoder RCE · Node 20 / 23 / 25 หมดอายุ ไม่ได้แพตช์ |
| `sharp` | **0.35.5** | ส่วนหนึ่งของ image-processing RCE chain |

ตรวจหลังอัป (ต้องไม่มี advisory ค้าง):

```bash
node -v
npm audit --omit=dev
```
<!-- security-baseline:2026-10-31 end -->

<!-- branch-lifecycle:start -->
## Branch & Worktree Lifecycle

The owner cannot track many parallel branches/worktrees — leftovers are a bug.

1. Work on the current branch for small/medium tasks. Create a branch or worktree only for
   risky/large work or when asked — at most one extra per task.
2. When done, finish without asking: verify → commit → merge into `main` (default branch)
   locally → re-verify → `git worktree remove <path>` (no `--force`) + `git worktree prune`
   → `git branch -d <branch>` (never `-D`).
3. Stop and ask instead if checks fail, the merge conflicts, `main` has uncommitted
   changes, the branch is shared, or a PR was requested. Name the leftover — never silent.
4. Never push unless asked. Final report shows `git branch` and `git worktree list`.
<!-- branch-lifecycle:end -->

<!-- secure-coding:start -->
## 🛡️ Secure coding rules (apply to every change)

1. **Secrets** — never commit, log, print, or paste `.env` values, keys, tokens, or passwords.
   Read them from env vars; keep `.env*` in `.gitignore`. A secret found in code or git
   history → stop and tell the owner (it must be rotated, not just deleted).
2. **Input & injection** — validate all input server-side. Parameterized queries / ORM only,
   no SQL built by string concat. Escape output (no `{!! !!}` / `dangerouslySetInnerHTML`
   / `v-html` with user data). No `eval`, shell exec, or dynamic include on user input.
3. **AuthN / AuthZ** — every new or changed route/endpoint/action has authentication and an
   authorization or ownership check (prevent IDOR). CSRF protection on state changes.
   Rate-limit login, OTP, password reset, and public APIs.
4. **Files** — check type/size on upload, store outside the web root with random names,
   block path traversal, never serve user uploads as executable.
5. **Sensitive data** — no passwords, tokens, payment data, or PII in logs or error pages.
   Hash passwords (bcrypt/argon2). Cookies `HttpOnly` + `Secure` + `SameSite`.
6. **Config** — production: debug off, no wildcard CORS with credentials, security headers
   on, no default credentials, no admin/debug routes exposed.
7. **Dependencies** — before adding a package or deploying, run the audit
   (`composer audit` / `npm audit --omit=dev` / `pip-audit` / `cargo audit`) and check the
   🔒 Security baseline (this file, or the global one). No new dependency without a reason.
8. **Found a vulnerability?** — report it with evidence (`file:line`), severity, and fix.
   Exploitable issues get fixed (own commit) before feature work; ask the owner before
   fixing if it changes behavior. Never ignore one silently. Use the `security-audit`
   (find) and `security-hardening` (fix) skills.
9. **Final report** — state the security impact of the change, even if it is "none".
<!-- secure-coding:end -->

## Admin UI

ก่อนสร้างปุ่ม ช่องกรอก กล่องยืนยัน หรือตารางใน `admin/` ให้เลือกจาก `admin/docs/ui-components.md` ก่อนเสมอ ห้ามสร้างซ้ำ
