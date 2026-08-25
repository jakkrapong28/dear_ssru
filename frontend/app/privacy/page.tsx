import Link from 'next/link';

export default function PrivacyPage() {
  return <main className="policy-page"><Link className="brand" href="/"><span className="brand-stamp">♡</span><span>Dear SSRU</span></Link><article><p className="eyebrow"><span>✦</span> ความเป็นส่วนตัว</p><h1>เราเก็บเท่าที่จำเป็นต่อการจับคู่</h1><p>อีเมลใช้ยืนยันสมาชิกและไม่แสดงสู่สาธารณะ รูป โปรไฟล์ และคำขอตอบกลับใช้เพื่อให้บริการตามที่เจ้าของบัญชียินยอม สมาชิกขอลบข้อมูลหรือปิดโปสการ์ดได้</p><h2>ข้อมูลที่ไม่เปิดเผย</h2><p>อีเมล รหัสนักศึกษา ช่องทางติดต่อ และรายการผู้ที่คุณสนใจจะไม่ปรากฏบนโปสการ์ด</p><h2>การรายงาน</h2><p>ผู้ดูแลจะเข้าถึงข้อมูลเพิ่มเติมเฉพาะเมื่อจำเป็นต่อการตรวจสอบรายงานและความปลอดภัยของสมาชิก</p></article></main>;
}
