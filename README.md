# Dear SSRU

เว็บโปสการ์ดทำความรู้จักกันสำหรับสมาชิกที่ใช้อีเมล `@ssru.ac.th`

## Stack

- Next.js + TypeScript — หน้าเว็บ
- Express + TypeScript — API และการตรวจ Google token
- MongoDB + Mongoose — ผู้ใช้ โปสการ์ด คำขอ บทสนทนา ข้อความ และรายงาน
- Cloudinary — รูปที่สมาชิกอัปโหลด

## โครงสร้าง

- `frontend/` — Next.js, หน้าเว็บ และรูปมอส
- `backend/` — Express API, MongoDB models และระบบอัปโหลด
- root — คำสั่งรันทั้งสองฝั่งและ deployment config

## เริ่มบนเครื่อง

1. คัดลอกค่าจาก `.env.example` ไป `.env.local` แล้วแก้ค่าที่ต้องการ
2. รัน `npm run install:all`
3. รัน `npm run dev` จาก root เพื่อเปิดทั้งสองฝั่ง
4. เปิด `http://localhost:3000`

การเข้าสู่ระบบใช้ Google Identity Services เท่านั้น ต้องตั้ง `NEXT_PUBLIC_GOOGLE_CLIENT_ID` และ `GOOGLE_CLIENT_ID` ก่อนทดสอบ หากไม่ใส่ `MONGODB_URI` ข้อมูลจะอยู่ในหน่วยความจำและหายเมื่อปิด API

## เปิดใช้ระบบจริง

- สร้าง Google OAuth Web Client และใส่ Client ID เดียวกันใน `NEXT_PUBLIC_GOOGLE_CLIENT_ID` และ `GOOGLE_CLIENT_ID`
- ใน MongoDB Atlas สร้าง Database User, อนุญาต Network Access ของเครื่อง/API และใส่ connection string ใน `MONGODB_URI` (แนะนำตั้งชื่อฐานข้อมูลท้าย URL เช่น `/dear-ssru`)
- เปลี่ยน `JWT_SECRET` เป็นค่าสุ่มยาว
- ใส่อีเมลเจ้าของเว็บเพียงบัญชีเดียวใน `OWNER_EMAIL` เมนูและ API ผู้ดูแลจะเปิดให้บัญชีนี้เท่านั้น
- ใส่ Cloudinary credentials ทั้งสามค่า
- ตั้ง `BACKEND_URL` ที่ Vercel เป็น URL ของ Express ส่วนหน้าเว็บจะเรียก `/api` ผ่าน Vercel เพื่อให้คุกกี้ทำงานบน Safari และ Chrome มือถือ
- ตั้ง `WEB_ORIGIN` ที่ Render เป็น URL ของ Next.js

## Deploy

- ใช้ Git repository เดียวกันสำหรับทั้งสองบริการ
- Frontend: Vercel ตั้ง Root Directory เป็น `frontend` แล้วอ่าน `frontend/vercel.json`
- API: Render อ่าน `render.yaml`, ตั้ง Root Directory เป็น `backend`, ใช้ `npm run build`, `npm start` และตรวจ `/health`
- ตั้ง `BACKEND_URL` และ `NEXT_PUBLIC_GOOGLE_CLIENT_ID` ที่ Vercel
- ตั้งค่า MongoDB, Google, owner, CORS และ Cloudinary ตามรายการใน `render.yaml` ที่ Render
- นำ URL ของ Vercel ไปใส่ `WEB_ORIGIN` ที่ Render และ Authorized JavaScript origins ใน Google Cloud

โปสการ์ดมอสถูก seed เป็นการ์ดแนะนำใบแรกหลัง onboarding จากรูปใน `frontend/public/mos` และเปิด IG ตามที่เจ้าของเว็บกำหนด การ์ดสมาชิกทั่วไปจะไม่ส่งข้อมูล Instagram ออกจาก endpoint สุ่มโปสการ์ด

สมาชิกส่งข้อความแรกเป็นคำขอได้ เจ้าของโปสการ์ดจะเห็นในหน้า Inbox และเลือกตอบรับหรือปฏิเสธ เมื่อรับแล้วทั้งคู่จึงคุยต่อและเห็น Instagram ที่อีกฝ่ายกรอกไว้ หน้า Inbox ดึงข้อความใหม่ทุก 4 วินาทีในเวอร์ชัน MVP นี้
# dear_ssru
