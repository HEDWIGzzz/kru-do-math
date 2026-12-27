# KRU DO MATH — Cloudflare Workers + D1

ฐานข้อมูลแยกจากงานแผนเดิม ชื่อแนะนำ `kru-do-math` (D1), Worker `kru-do-math-api`.
ยังไม่เผยแพร่จริง ให้ทดสอบ Worker ก่อนตั้งค่าเว็บเดิม

1. สร้างฐาน D1 ใหม่ในบัญชี Cloudflare ของเจ้าของเว็บ
2. สร้าง Worker จาก worker.mjs (หรือใช้ Wrangler กับ config ด้านล่าง) และเพิ่ม D1 binding ชื่อ DB
3. เพิ่ม Secret ชื่อ KDM_PASSWORD เป็นรหัสสุ่ม 16–128 ตัวอักษรใน Worker Settings ห้ามเก็บใน Git และห้ามส่งในแชต
4. เปิด https://<ชื่อ-worker>.<subdomain>.workers.dev/api ตรวจ ok:true, rev:1 และ 124 รายการ ระบบสร้างตารางและ seed อัตโนมัติ
5. ก่อนเชื่อมเว็บไซต์ ทดสอบ auth, บันทึกและกู้คืนจากข้อมูลทดสอบแยกฐานจริง ใช้รหัสห้อง/นักเรียนสมมติเท่านั้น
6. ตั้ง window.KDM_ENDPOINT ใน assets/kdm-config.js เป็น URL /api ที่ตรวจแล้ว และเพิ่ม version ของ manager.js สำหรับ cache จากนั้นเผยแพร่เว็บเดิม
7. ทดสอบการเข้าใช้และเปิดสื่อด้วยบัญชีจริง ไม่เผยแพร่รหัสหรือคะแนน

`node test.mjs` ทดสอบ Worker กับ SQLite จำลอง binding D1 (ยังไม่ใช่การทดสอบบน Cloudflare จริง)
รองรับ catalog, auth, revision CAS, restore, scoring, session 10 นาที; อนุญาต CORS เฉพาะ origin GitHub Pages เดิม
ไฟล์สื่อใช้ลิงก์เดิม Google Drive/GitHub ไม่ได้ย้ายไฟล์ขึ้น R2
ระบบมีรหัสผ่านครูหนึ่งชุด เก็บใน Secret และใช้ token อายุจำกัด คะแนนเก็บภายในฐาน D1 เท่านั้น (ส่งออกครั้งละไม่เกิน 10,000 รายการล่าสุด)
ไม่เก็บ IP ตรง ๆ แต่ใช้ hash เพื่อจำกัดอัตราการเริ่มงาน การเลือกนโยบายข้อมูลนักเรียนและระยะเก็บข้อมูลต้องดำเนินการโดยโรงเรียนก่อนเก็บข้อมูลจริง
