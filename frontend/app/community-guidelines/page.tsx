import Link from 'next/link';

export default function GuidelinesPage() {
  return <main className="policy-page"><Link className="brand" href="/"><span className="brand-stamp">♡</span><span>Dear SSRU</span></Link><article><p className="eyebrow"><span>✦</span> กติกาชุมชน</p><h1>ทำความรู้จักกันโดยเคารพขอบเขต</h1><ol><li>ผู้ใช้ต้องมีอายุ 18 ปีขึ้นไปและใช้บัญชี SSRU ของตนเอง</li><li>ห้ามแอบอ้าง คุกคาม ข่มขู่ หรือเผยแพร่ข้อมูลของผู้อื่น</li><li>ห้ามใช้พื้นที่เพื่อขายสินค้า สแปม หรือส่งเนื้อหาทางเพศโดยไม่ได้รับความยินยอม</li><li>การตอบรับคำขอไม่ได้หมายถึงความยินยอมในเรื่องอื่น และยกเลิกการติดต่อได้เสมอ</li><li>ผู้ดูแลระงับโปสการ์ดที่เสี่ยงต่อความปลอดภัยระหว่างตรวจสอบได้</li></ol></article></main>;
}
