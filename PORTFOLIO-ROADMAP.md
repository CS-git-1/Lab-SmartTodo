# Smart Todo — Project Roadmap & Task Reminders

> เอกสารบันทึกแผนงาน สิ่งที่ทำสำเร็จแล้ว และงานที่จะทำต่อในรอบถัดไปสำหรับโปรเจกต์ Smart Todo

---

## 📌 สถานะปัจจุบัน & สิ่งที่ทำสำเร็จแล้ว (Completed)

- [x] **Frontend Modern UI & Stats Dashboard:**
  - ติดตั้ง Lucide Icons, การ์ดสรุปสถิติงาน (ทั้งหมด / ยังไม่เสร็จ / เสร็จแล้ว), Progress Bar
- [x] **Azure Container Apps Deployment:**
  - Multi-stage Dockerfile รวม Frontend และ Backend เสิร์ฟบนพอร์ต 3000 เดียวกัน
  - Deploy ขึ้น Production บน Azure Container Apps (`app-todo-api-01`)
- [x] **ระบบรูปโปรไฟล์ Avatar 30×30 px:**
  - Auto-resize ด้วย HTML5 Canvas เหลือ 30×30 px บีบอัดเป็น WebP (~1 KB)
  - จัดเก็บข้อความ Base64 สั้นๆ ลงตาราง `dbo.Users.AvatarUrl` ไม่เปลืองเนื้อที่
- [x] **หน้าจัดการข้อมูลส่วนตัว (Profile View):**
  - แสดงและแก้ไข Display Name (จำกัด 1–100 ตัวอักษร, อนุญาตเฉพาะตัวอักษรไทย-อังกฤษ และตัวเลข)
  - แสดงอีเมล (Read-only) และปุ่มเปลี่ยนรูปโปรไฟล์
- [x] **ระบบเปลี่ยนรหัสผ่าน (Change Password) & ปุ่มเปิดดูรหัสผ่าน 👁️:**
  - ช่องรหัสผ่านเดิม, รหัสผ่านใหม่, และยืนยันรหัสผ่านใหม่
  - ปุ่มสลับดูรหัสผ่าน (Eye / EyeOff toggle) ทุกช่อง ทั้งในหน้า Profile และ AuthForm
  - เพิ่มช่องยืนยันรหัสผ่าน (Confirm Password) ในหน้า Register และ Reset Password
- [x] **SQL Injection Hardening & Security Audit:**
  - Parameterized Queries 100% ผ่าน `mssql.request().input()`
  - ตรวจสอบ `npm audit` พบช่องโหว่ 0 รายการ (0 vulnerabilities)

---

## ⏳ รายการที่จะทำในครั้งหน้า (Reminders for Next Session)

> 🔔 **ข้อเตือนความจำสำหรับครั้งถัดไป:**

1. **Deploy การเปลี่ยนแปลงล่าสุดขึ้น Azure Container Apps:**
   - นำโค้ดหน้า Profile, เปลี่ยนรหัสผ่าน, ปุ่มดวงตา 👁️, และลูกเล่น UI ใหม่ Build & Push ขึ้น Azure
2. **DevOps & DevSecOps Pipeline (GitHub Actions):**
   - CI Pipeline: ตรวจสอบ Lint, Automated Testing (Vitest + Supertest)
   - DevSecOps Security Scans: Gitleaks (Secret Scan), SCA (npm audit), Trivy (Container Scan)
   - CD Pipeline: Build & Deploy Revision อัตโนมัติเมื่อ Merge เข้า `main`
3. **แผนย้ายสู่ Permanent Free Hosting (ก่อน 11 ธ.ค. 2026):**
   - ปรับแต่งการเชื่อมต่อฐานข้อมูลสำหรับ PostgreSQL / Supabase / Neon
   - ปรับ Deploy Script สำหรับ Render / Vercel ก่อนปิดและลบ Azure Resources ทิ้งเพื่อหลีกเลี่ยงค่าใช้จ่าย

---

## 🎯 งานที่กำลังดำเนินการรอบนี้ (In Progress)

- [ ] **UI/UX Enhancements (ลูกเล่นยกระดับหน้าตาและประสบการณ์ใช้งาน):**
  - [ ] **Due Date Badges:** ป้ายสถานะวันครบกำหนด (เลยกำหนด / วันนี้ / พรุ่งนี้) พร้อมสีเตือนชัดเจน
  - [ ] **Drag & Drop Task Reorder:** คลิกและลากสลับลำดับการ์ดงาน (ต่อยอดจากคอลัมน์ `sortOrder`)
  - [ ] **Dark Mode / Light Mode:** สลับโหมดมืด-สว่าง พร้อมจำค่าไว้ใน `localStorage`
