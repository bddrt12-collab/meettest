# meettest — เว็บจองห้องประชุม

เว็บจองห้องประชุม 4 ห้อง หน้าเว็บเป็นไฟล์เดียว `index.html` (HTML + CSS + JavaScript ธรรมดา)
ข้อมูลผู้ใช้และการจองเก็บใน **Neon Postgres** ผ่าน API บน **Vercel Functions** จึงแชร์กันได้ทุกเครื่อง

## โครงสร้าง

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | หน้าเว็บ (Login + ตารางจอง) |
| `api/auth.js` | สมัครสมาชิก / เข้าสู่ระบบ / ออกจากระบบ |
| `api/bookings.js` | ดู / จอง / ยกเลิกการจอง |
| `lib/db.js` | เชื่อมต่อฐานข้อมูล, hash รหัสผ่าน, ตรวจ session |
| `schema.sql` | โครงสร้างตาราง users, sessions, bookings |
| `SPEC.md` | สเปกต้นฉบับ |

## Deploy บน Vercel

1. สร้างตารางใน Neon โดยรัน `schema.sql` (โปรเจกต์ Neon `meettest` สร้างตารางไว้แล้ว)
2. ที่ Vercel กด **Add New → Project** แล้ว Import repo `meettest` (Framework Preset: Other)
3. ใส่ Environment Variable `DATABASE_URL` = connection string ของ Neon (หน้า Neon Console → ปุ่ม Connect)
4. กด **Deploy**

## กฎที่ระบบตรวจ (ฝั่งเซิร์ฟเวอร์)

- ต้อง login ก่อนจึงดูและจองได้
- หนึ่งช่อง (ห้อง + วัน + ชั่วโมง) จองได้ครั้งเดียว (มี UNIQUE constraint ในฐานข้อมูล)
- ยกเลิกได้เฉพาะการจองของตัวเอง
- จองย้อนหลังไม่ได้ (ยึดเวลาประเทศไทย)
- ชื่อผู้ใช้ห้ามซ้ำ ชื่อผู้ใช้ รหัสผ่าน และหัวข้อห้ามว่าง
- รหัสผ่านเก็บแบบ hash (scrypt) ไม่เก็บข้อความตรง ๆ
