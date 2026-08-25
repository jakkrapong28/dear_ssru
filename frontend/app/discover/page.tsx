'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import AppHeader from '@/components/AppHeader';
import { apiFetch } from '@/lib/api';

type Postcard = {
  id: string;
  nickname: string;
  age: number;
  faculty: string;
  program: string;
  intention: string;
  bio: string;
  interests: string[];
  images: string[];
  featured: boolean;
  featureLabel: string;
  instagram?: string;
};

const reportReasons = [
  'แอบอ้างบุคคลอื่น',
  'ข้อความหรือรูปไม่เหมาะสม',
  'คุกคามหรือทำให้ไม่สบายใจ',
  'สแปมหรือขายของ',
  'อื่น ๆ',
] as const;

export default function DiscoverPage() {
  const [cards, setCards] = useState<Postcard[]>([]);
  const [index, setIndex] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [composer, setComposer] = useState(false);
  const [message, setMessage] = useState('สวัสดี เราเห็นโปสการ์ดแล้วอยากทำความรู้จัก :)');
  const [sent, setSent] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<(typeof reportReasons)[number]>('ข้อความหรือรูปไม่เหมาะสม');
  const [reportDetail, setReportDetail] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reportSent, setReportSent] = useState(false);
  const pointerStartX = useRef<number | null>(null);

  const loadCards = useCallback(async () => {
    try {
      setLoading(true);
      const welcome = new URLSearchParams(window.location.search).get('welcome') === '1';
      const result = await apiFetch<{ cards: Postcard[] }>(`/api/postcards/random${welcome ? '?welcome=1' : ''}`);
      setCards(result.cards); setIndex(0); setPhotoIndex(0);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'โหลดโปสการ์ดไม่สำเร็จ');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadCards, 0);
    return () => window.clearTimeout(timer);
  }, [loadCards]);
  const card = cards[index];

  const previousPhoto = () => {
    if (!card?.images?.length) return;
    setPhotoIndex((current) => (current - 1 + card.images.length) % card.images.length);
  };

  const nextPhoto = () => {
    if (!card?.images?.length) return;
    setPhotoIndex((current) => (current + 1) % card.images.length);
  };

  const next = () => {
    if (!cards.length) return;
    setIndex((current) => (current + 1) % cards.length);
    setPhotoIndex(0); setComposer(false); setSent(false); setReportOpen(false); setReportSent(false);
  };

  const sendReply = async () => {
    if (!card) return;
    try {
      await apiFetch('/api/replies', { method: 'POST', body: JSON.stringify({ postcardId: card.id, message }) });
      setSent(true); setComposer(false);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'ส่งไม่สำเร็จ'); }
  };

  const report = async () => {
    if (!card) return;
    try {
      setReporting(true); setError('');
      await apiFetch('/api/reports', { method: 'POST', body: JSON.stringify({ postcardId: card.id, reason: reportReason, detail: reportDetail.trim() }) });
      setReportSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'รายงานไม่สำเร็จ');
    } finally { setReporting(false); }
  };

  return (
    <main className="member-page discover-page">
      <AppHeader current="discover" />
      <section className="discover-heading"><div><p className="eyebrow"><span>✦</span> สุ่มใหม่โดยไม่จัดอันดับความดัง</p><h1>โปสการ์ดที่ลอยมาหาคุณ</h1></div><button className="shuffle-button" type="button" onClick={loadCards}>↻ สุ่มชุดใหม่</button></section>
      {error ? <p className="form-error discover-error" role="alert">{error}</p> : null}
      {loading ? <div className="postcard-loading">กำลังปล่อยโปสการ์ดลอยมา…</div> : card ? (
        <section className="discover-stage">
          <article className={`feature-postcard ${card.featured ? 'is-featured' : ''}`}>
            {card.featured ? <div className="feature-ribbon">✦ {card.featureLabel}</div> : null}
            <div
              className="feature-photo"
              onPointerDown={(event) => { pointerStartX.current = event.clientX; }}
              onPointerUp={(event) => {
                if (pointerStartX.current === null) return;
                const distance = event.clientX - pointerStartX.current;
                if (Math.abs(distance) > 36) {
                  if (distance > 0) previousPhoto(); else nextPhoto();
                }
                pointerStartX.current = null;
              }}
              onPointerCancel={() => { pointerStartX.current = null; }}
            >
              {card.images?.[photoIndex] ? <img src={card.images[photoIndex]} alt={`${card.nickname} รูปที่ ${photoIndex + 1}`} decoding="async" /> : <span>{card.nickname.slice(0, 1)}</span>}
              {card.images?.length > 1 ? <><button className="photo-arrow photo-arrow--left" type="button" onClick={previousPhoto} aria-label="รูปก่อนหน้า">‹</button><button className="photo-arrow photo-arrow--right" type="button" onClick={nextPhoto} aria-label="รูปถัดไป">›</button><span className="swipe-hint">แตะลูกศรหรือปัดเพื่อเปลี่ยนรูป</span></> : null}
              {card.images?.length > 1 ? <div className="photo-dots">{card.images.map((_, itemIndex) => <button key={itemIndex} aria-label={`ดูรูปที่ ${itemIndex + 1}`} className={photoIndex === itemIndex ? 'is-current' : ''} onClick={() => setPhotoIndex(itemIndex)} />)}</div> : null}
            </div>
            <div className="feature-copy">
              <div className="feature-title"><div><h2>{card.nickname}, {card.age}</h2><p>{[card.faculty, card.program].filter(Boolean).join(' · ')}</p></div><span>{card.intention}</span></div>
              <blockquote>“{card.bio}”</blockquote>
              <div className="tag-row">{card.interests.map((interest) => <span key={interest}>{interest}</span>)}</div>
              {card.featured && card.instagram ? <a className="featured-instagram" href={`https://instagram.com/${card.instagram}`} target="_blank" rel="noreferrer">◎ @{card.instagram}</a> : <p className="privacy-note">ช่องทางติดต่อจะยังไม่แสดงจนกว่าเจ้าของโปสการ์ดจะตอบรับ</p>}
            </div>
          </article>
          <div className="discover-actions">
            <button className="round-action secondary" type="button" onClick={() => { setReportOpen(true); setReportSent(false); }} aria-label="รายงาน">!</button>
            <button className="skip-button" type="button" onClick={next}>ไว้ใบหน้า</button>
            <button className="reply-button" type="button" onClick={() => setComposer(true)} disabled={sent}>{sent ? 'ส่งคำขอแล้ว ✓' : '✉ ส่งโปสการ์ดตอบกลับ'}</button>
          </div>
          <p className="card-count">ใบที่ {index + 1} จาก {cards.length}</p>
        </section>
      ) : <div className="postcard-loading">ยังไม่มีโปสการ์ด ลองกลับมาใหม่อีกครั้งนะ</div>}

      {composer && card ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setComposer(false)}>
          <section className="reply-modal" role="dialog" aria-modal="true" aria-labelledby="reply-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setComposer(false)} aria-label="ปิด">×</button>
            <p className="eyebrow"><span>✦</span> ส่งได้หนึ่งข้อความก่อนตอบรับ</p>
            <h2 id="reply-title">เขียนตอบกลับถึง {card.nickname}</h2>
            <textarea maxLength={240} value={message} onChange={(event) => setMessage(event.target.value)} autoFocus />
            <div className="modal-footer"><small>{message.length}/240</small><button className="primary-button" type="button" onClick={sendReply}>ส่งคำขอทำความรู้จัก</button></div>
          </section>
        </div>
      ) : null}

      {reportOpen && card ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => !reporting && setReportOpen(false)}>
          <section className="reply-modal report-modal" role="dialog" aria-modal="true" aria-labelledby="report-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="modal-close" type="button" onClick={() => setReportOpen(false)} aria-label="ปิด" disabled={reporting}>×</button>
            {reportSent ? (
              <div className="report-success" role="status">
                <span>✓</span>
                <p className="eyebrow">ส่งให้ผู้ดูแลแล้ว</p>
                <h2 id="report-title">ขอบคุณที่ช่วยดูแลพื้นที่นี้</h2>
                <p>ผู้ดูแลจะตรวจสอบโปสการ์ดของ {card.nickname} โดยข้อมูลผู้รายงานจะไม่ถูกแสดงต่อเจ้าของโปสการ์ด</p>
                <button className="primary-button" type="button" onClick={() => setReportOpen(false)}>กลับไปดูโปสการ์ด</button>
              </div>
            ) : (
              <>
                <p className="eyebrow"><span>!</span> รายงานอย่างเป็นส่วนตัว</p>
                <h2 id="report-title">มีอะไรผิดปกติกับโปสการ์ดนี้?</h2>
                <p className="report-intro">เลือกเหตุผลที่ใกล้เคียงที่สุด ผู้ดูแลจะเป็นคนตรวจสอบก่อนดำเนินการทุกครั้ง</p>
                <div className="report-options" role="radiogroup" aria-label="เหตุผลที่รายงาน">
                  {reportReasons.map((reason) => <button className={reportReason === reason ? 'is-selected' : ''} type="button" role="radio" aria-checked={reportReason === reason} onClick={() => setReportReason(reason)} key={reason}><span>{reportReason === reason ? '✓' : ''}</span>{reason}</button>)}
                </div>
                <label className="report-detail"><span>รายละเอียดเพิ่มเติม (ไม่บังคับ)</span><textarea maxLength={500} value={reportDetail} onChange={(event) => setReportDetail(event.target.value)} placeholder="เล่าให้ผู้ดูแลเข้าใจได้ง่ายขึ้น" /></label>
                <div className="modal-footer"><button className="modal-cancel" type="button" onClick={() => setReportOpen(false)} disabled={reporting}>ยกเลิก</button><button className="report-submit" type="button" onClick={report} disabled={reporting}>{reporting ? 'กำลังส่ง…' : 'ส่งรายงาน'}</button></div>
              </>
            )}
          </section>
        </div>
      ) : null}
    </main>
  );
}
