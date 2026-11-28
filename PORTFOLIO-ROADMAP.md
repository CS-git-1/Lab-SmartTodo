# Smart Todo — Project Roadmap & Task Reminders

> เอกสารบันทึกแผนงาน สิ่งที่ทำสำเร็จแล้ว และงานที่จะทำต่อในรอบถัดไปสำหรับโปรเจกต์ Smart Todo (อัปเดต 2026-11-29 — Branch `feat/smart-todo-v2`)

---

## 📌 สถานะปัจจุบัน & สิ่งที่ทำสำเร็จแล้ว (Completed)

- [x] **Frontend Modern UI, Dashboard & Charts:**
  - ติดตั้ง Lucide Icons, การ์ดสรุปสถิติงาน, Progress Bar และ Dashboard Analytics (`DashboardView.jsx`)
  - Collapsible Sidebar พร้อมเมนูสลับมุมมอง, โหมดมืด-สว่าง (Dark/Light Mode จำค่าใน `localStorage`), และปรับขนาดตัวอักษร
- [x] **Projects / Categories Management:**
  - CRUD หมวดหมู่/โปรเจกต์ (สร้าง, กรองตามหมวดหมู่, แก้ไขชื่อแบบ Inline ใน `Sidebar.jsx`, ลบหมวดหมู่)
  - จำกัดความยาวและตัดคำด้วย ellipsis (`max-width`) เพื่อไม่ให้กล่องตัวกรองและป้ายการ์ดล้น
- [x] **Task UX & Shared Filter Components:**
  - **Due Date Badges:** ป้ายสถานะวันครบกำหนด (เลยกำหนด / วันนี้ / พรุ่งนี้) พร้อมสีเตือนชัดเจน
  - **Drag & Drop Task Reorder:** คลิกและลากสลับลำดับการ์ดงาน (ต่อยอดจากคอลัมน์ `sortOrder`)
  - **Shared `IconSelect` & `taskOptions`:** ใช้ dropdown ไอคอนชุดเดียวกันทั้งหน้าสร้างงานใหม่ (`TodoForm.jsx`) และแถบตัวกรอง (`TodoFilter.jsx`) พร้อมแก้สีปุ่ม hover ใน Dark Mode
  - **Real-time Search:** ค้นหาชื่องานและรายละเอียดทันทีขณะพิมพ์ พร้อมคีย์ลัด `/`
- [x] **ระบบรูปโปรไฟล์ & Profile View:**
  - Auto-resize Avatar 30×30 px ด้วย HTML5 Canvas (WebP ~1 KB) เก็บใน `dbo.Users.AvatarUrl`
  - แก้ไข Display Name (1–100 ตัวอักษร), แสดงอีเมล (Read-only) และเปลี่ยนรหัสผ่านพร้อมปุ่มสลับดูรหัสผ่าน 👁️
- [x] **Authentication UX & Security Hardening:**
  - ปรับหน้า Login (`AuthForm.jsx`) ช่องกรอกแบบใหม่, ปุ่ม "ลืมรหัส?" / "สมัครสมาชิก" บรรทัดเดียวกัน, ปิด browser `@` popup ด้วย `noValidate` และแสดงข้อความแจ้งเตือนภาษาไทยที่ชัดเจน
  - **SQL Injection Hardening:** Parameterized Queries 100% ผ่าน `mssql.request().input()` และตรวจ `npm audit` พบ 0 vulnerabilities
  - **Rate Limiting / Lockout (`rateLimit.js`):** จำกัด Login ผิดไม่เกิน **3 ครั้ง / 15 นาที** (`IP + Email`, ตอบ `429 TOO_MANY_REQUESTS`), จำกัด Register และ Forgot Password **5 ครั้ง / 15 นาที ต่อ IP**
- [x] **Azure Container Apps Deployment:**
  - Multi-stage Dockerfile รวม Frontend และ Backend เสิร์ฟบนพอร์ต 3000 เดียวกัน
  - Deploy ล่าสุดจากสาขา `feat/smart-todo-v2` (commit `6108dac`) ขึ้น `app-todo-api-01` (image `v20261129-0231`, revision `app-todo-api-01--0000012`)

---

## ⏳ รายการที่จะทำในครั้งหน้า (Reminders for Next Session)

> 🔔 **ข้อเตือนความจำสำหรับครั้งถัดไป:**

1. **Merge & Portfolio Presentation:**
   - Merge สาขา `feat/smart-todo-v2` เข้า `main` และสร้าง `README.md` สำหรับหน้า GitHub Portfolio
2. **Security Enhancements (Optional Next Step):**
   - เพิ่ม **CAPTCHA** (แนะนำ Cloudflare Turnstile) ในหน้า Register / Login
   - เพิ่มระบบ **ยืนยันอีเมล (Email Verification)** ตอนสมัครสมาชิก
3. **DevOps & DevSecOps Pipeline (GitHub Actions):**
   - CI Pipeline: ตรวจสอบ Lint, Automated Testing (Vitest + Supertest)
   - DevSecOps Security Scans: Gitleaks (Secret Scan), SCA (npm audit), Trivy (Container Scan)
   - CD Pipeline: Build & Deploy Revision อัตโนมัติเมื่อ Merge เข้า `main`
4. **แผนย้ายสู่ Permanent Free Hosting (ก่อน 11 ธ.ค. 2026):**
   - ปรับแต่งการเชื่อมต่อฐานข้อมูลสำหรับ PostgreSQL / Supabase / Neon
   - ปรับ Deploy Script สำหรับ Render / Vercel ก่อนปิดและลบ Azure Resources ทิ้งเพื่อหลีกเลี่ยงค่าใช้จ่าย
