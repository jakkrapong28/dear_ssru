export default function Home() {
  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Dear SSRU หน้าหลัก">
          <span className="brand-stamp" aria-hidden="true">♡</span>
          <span>Dear SSRU</span>
        </a>
        <nav className="site-nav" aria-label="เมนูหลัก">
          <a href="#how-it-works">วิธีใช้งาน</a>
          <a href="#safety">ความปลอดภัย</a>
        </nav>
        <a className="header-signin" href="/signin">เข้าสู่ระบบ</a>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span aria-hidden="true">✦</span> พื้นที่ของคนในรั้วเดียวกัน</p>
          <h1>บางทีคนที่ใช่<br />อาจอยู่ใน<span>มอเดียวกัน</span></h1>
          <p className="hero-description">
            เขียนโปสการ์ดแนะนำตัวหนึ่งใบ แล้วออกไปค้นพบเพื่อนใหม่
            คนคุย หรือความสัมพันธ์ที่สบายใจ
          </p>
          <div className="hero-actions">
            <a className="google-signin" href="/signin">
              <span className="google-symbol" aria-hidden="true">G</span>
              เข้าสู่ระบบด้วยอีเมล SSRU
            </a>
            <a className="learn-more" href="#how-it-works">ดูวิธีใช้งาน <span aria-hidden="true">↓</span></a>
          </div>
          <p className="signin-requirement">
            รับเฉพาะบัญชี Google @ssru.ac.th · อายุ 18 ปีขึ้นไป · ไม่แสดงอีเมลบนโปรไฟล์
          </p>
        </div>

        <div className="postcard-scene" aria-label="ตัวอย่างโปสการ์ดจากสมาชิก">
          <div className="scene-glow" aria-hidden="true" />
          <article className="landing-postcard landing-postcard--one">
            <div className="postage-mark" aria-hidden="true">SSRU<br /><strong>♡</strong></div>
            <div className="postcard-lines" aria-hidden="true"><span /><span /><span /></div>
            <h2>ถึงใครบางคน,</h2>
            <p>ถ้ามีเพลงที่ฟังวนทั้งวัน ส่งมาแลกกันได้นะ</p>
            <div className="postcard-tags"><span>ดนตรี</span><span>กาแฟ</span></div>
          </article>
          <article className="landing-postcard landing-postcard--two">
            <div className="postage-mark" aria-hidden="true">DEAR<br /><strong>✿</strong></div>
            <div className="postcard-lines" aria-hidden="true"><span /><span /><span /></div>
            <h2>แพรว, 21</h2>
            <p>ชอบหนังอินดี้ เดินเล่น และบทสนทนาที่ไม่ต้องรีบจบ</p>
            <div className="postcard-tags"><span>หนัง</span><span>เดินเล่น</span></div>
          </article>
          <p className="scene-note">หนึ่งโปสการ์ด อาจเริ่มบทสนทนาดี ๆ ได้</p>
        </div>
      </section>

      <section className="how-it-works" id="how-it-works">
        <div className="section-heading">
          <p>เริ่มต้นง่าย ๆ</p>
          <h2>เขียนหนึ่งใบ แล้วปล่อยให้ความบังเอิญทำงาน</h2>
        </div>
        <ol className="steps">
          <li><span>01</span><h3>ยืนยันตัวตน</h3><p>เข้าสู่ระบบด้วยบัญชี Google ของมหาวิทยาลัยเท่านั้น</p></li>
          <li><span>02</span><h3>เขียนโปสการ์ด</h3><p>เลือกภาพ แนะนำตัว และบอกว่าคุณอยากรู้จักใคร</p></li>
          <li><span>03</span><h3>สุ่มค้นพบ</h3><p>ดูโปสการ์ดที่สับลำดับใหม่ โดยไม่จัดอันดับความนิยม</p></li>
          <li><span>04</span><h3>ส่งคำตอบกลับ</h3><p>อีกฝ่ายตอบรับก่อน ระบบจึงเปิดช่องทางติดต่อที่เลือกไว้</p></li>
        </ol>
      </section>

      <section className="safety-section" id="safety">
        <div>
          <p className="eyebrow"><span aria-hidden="true">✦</span> ปลอดภัยก่อนเสมอ</p>
          <h2>คุณเป็นคนเลือกว่าจะให้ใครเข้ามาใกล้แค่ไหน</h2>
        </div>
        <div className="safety-points">
          <p><strong>ไม่เปิดเผย IG บนโปสการ์ด</strong><span>ช่องทางติดต่อจะเปิดเมื่อคุณตอบรับคำขอเท่านั้น</span></p>
          <p><strong>บล็อกและรายงานได้ทันที</strong><span>โปสการ์ดที่ถูกรายงานหลายครั้งจะถูกซ่อนเพื่อตรวจสอบ</span></p>
          <p><strong>ข้อมูลเท่าที่จำเป็น</strong><span>อีเมลและรหัสนักศึกษาไม่ปรากฏต่อสมาชิกคนอื่น</span></p>
        </div>
      </section>

      <footer className="site-footer">
        <div className="brand"><span className="brand-stamp" aria-hidden="true">♡</span><span>Dear SSRU</span></div>
        <p>โครงการอิสระสำหรับนักศึกษา ไม่ใช่ช่องทางอย่างเป็นทางการของมหาวิทยาลัย</p>
        <div><a href="/community-guidelines">กติกาชุมชน</a><a href="/privacy">ความเป็นส่วนตัว</a></div>
      </footer>
    </main>
  );
}
