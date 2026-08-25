'use client';

import { useCallback, useEffect, useState } from 'react';
import AppHeader from '@/components/AppHeader';
import { FACULTIES, programsFor } from '@/lib/academics';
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

type SearchResponse = { cards: Postcard[]; total: number; page: number; hasMore: boolean };
type Filters = { faculty: string; program: string; intention: string; query: string };

const emptyFilters: Filters = { faculty: '', program: '', intention: '', query: '' };

export default function BrowsePage() {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [cards, setCards] = useState<Postcard[]>([]);
  const [selected, setSelected] = useState<Postcard | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [message, setMessage] = useState('สวัสดี เราเจอโปสการ์ดจากหน้าค้นหาแล้วอยากทำความรู้จัก :)');
  const [sent, setSent] = useState<Record<string, boolean>>({});
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const programOptions = programsFor(filters.faculty);

  const search = useCallback(async (activeFilters: Filters, targetPage = 1, append = false) => {
    try {
      setLoading(true); setError('');
      const params = new URLSearchParams({ page: String(targetPage), limit: '18' });
      if (activeFilters.faculty) params.set('faculty', activeFilters.faculty);
      if (activeFilters.program) params.set('program', activeFilters.program);
      if (activeFilters.intention) params.set('intention', activeFilters.intention);
      if (activeFilters.query.trim()) params.set('q', activeFilters.query.trim());
      const result = await apiFetch<SearchResponse>(`/api/postcards/search?${params}`);
      setCards((current) => append ? [...current, ...result.cards] : result.cards);
      setPage(result.page); setTotal(result.total); setHasMore(result.hasMore);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ค้นหาโปสการ์ดไม่สำเร็จ');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => search(emptyFilters), 0);
    return () => window.clearTimeout(timer);
  }, [search]);

  const openCard = (card: Postcard) => { setSelected(card); setPhotoIndex(0); setMessage('สวัสดี เราเจอโปสการ์ดจากหน้าค้นหาแล้วอยากทำความรู้จัก :)'); };
  const sendReply = async () => {
    if (!selected) return;
    try {
      await apiFetch('/api/replies', { method: 'POST', body: JSON.stringify({ postcardId: selected.id, message }) });
      setSent((current) => ({ ...current, [selected.id]: true }));
      setSelected(null);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'ส่งคำขอไม่สำเร็จ'); }
  };

  return (
    <main className="member-page browse-page">
      <AppHeader current="browse" />
      <section className="browse-hero">
        <p className="eyebrow"><span>✦</span> เลือกดูในแบบที่คุณชอบ</p>
        <h1>วันนี้อยากเจอใคร<br /><span>จากคณะไหน?</span></h1>
        <p>จะสายวิศวะ สาวบัญชี เด็กนิเทศ หรือใครที่ชอบอะไรเหมือนกัน ลองเลือกแล้วเปิดโปสการ์ดดู</p>
      </section>

      <form className="browse-filters" onSubmit={(event) => { event.preventDefault(); search(filters); }}>
        <label><span>คณะ / วิทยาลัย</span><select value={filters.faculty} onChange={(event) => setFilters({ ...filters, faculty: event.target.value, program: '' })}><option value="">ทั้งหมด</option>{FACULTIES.map((faculty) => <option value={faculty} key={faculty}>{faculty}</option>)}</select></label>
        <label><span>สาขา</span><select value={filters.program} disabled={!filters.faculty} onChange={(event) => setFilters({ ...filters, program: event.target.value })}><option value="">ทุกสาขา</option>{programOptions.map((program) => <option value={program} key={program}>{program}</option>)}</select></label>
        <label><span>กำลังมองหา</span><select value={filters.intention} onChange={(event) => setFilters({ ...filters, intention: event.target.value })}><option value="">ทั้งหมด</option><option>หาเพื่อน</option><option>หาคนคุย</option><option>หาความสัมพันธ์</option></select></label>
        <label className="browse-query"><span>ชื่อหรือความสนใจ</span><input value={filters.query} onChange={(event) => setFilters({ ...filters, query: event.target.value })} placeholder="เช่น ดนตรี วิ่ง คาเฟ่" /></label>
        <button className="browse-search-button" type="submit">ค้นหาโปสการ์ด</button>
      </form>

      <section className="browse-results">
        <div className="browse-results-heading"><div><h2>โปสการ์ดที่พบ</h2><p>{loading && !cards.length ? 'กำลังค้นหา…' : `${total} ใบ`}</p></div>{Object.values(filters).some(Boolean) ? <button type="button" onClick={() => { setFilters(emptyFilters); search(emptyFilters); }}>ล้างตัวกรอง</button> : null}</div>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div className="postcard-grid">
          {cards.map((card) => (
            <button className="browse-postcard" type="button" onClick={() => openCard(card)} key={card.id}>
              <div className="browse-postcard-photo">{card.images?.[0] ? <img src={card.images[0]} alt="" loading="lazy" decoding="async" /> : <span>{card.nickname.slice(0, 1)}</span>}{card.featured ? <em>เจ้าของเว็บแนะนำ</em> : null}</div>
              <div className="browse-postcard-copy"><div><h3>{card.nickname}, {card.age}</h3><span>{card.intention}</span></div><p>{card.program || card.faculty}</p><blockquote>“{card.bio}”</blockquote><div className="tag-row">{card.interests.slice(0, 3).map((interest) => <span key={interest}>{interest}</span>)}</div></div>
            </button>
          ))}
        </div>
        {!loading && !cards.length ? <div className="browse-empty"><strong>ยังไม่มีโปสการ์ดตรงกับที่เลือก</strong><p>ลองเปลี่ยนคณะ สาขา หรือค้นหาแบบกว้างขึ้นดูนะ</p></div> : null}
        {hasMore ? <button className="load-more-button" type="button" onClick={() => search(filters, page + 1, true)} disabled={loading}>{loading ? 'กำลังโหลด…' : 'ดูโปสการ์ดเพิ่ม'}</button> : null}
      </section>

      {selected ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setSelected(null)}>
          <section className="browse-detail-modal" role="dialog" aria-modal="true" aria-labelledby="browse-detail-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="modal-close" type="button" onClick={() => setSelected(null)} aria-label="ปิด">×</button>
            <div className="browse-detail-photo">{selected.images?.[photoIndex] ? <img src={selected.images[photoIndex]} alt={`${selected.nickname} รูปที่ ${photoIndex + 1}`} decoding="async" /> : <span>{selected.nickname.slice(0, 1)}</span>}{selected.images.length > 1 ? <div className="photo-dots">{selected.images.map((_, index) => <button type="button" key={index} className={photoIndex === index ? 'is-current' : ''} onClick={() => setPhotoIndex(index)} aria-label={`ดูรูปที่ ${index + 1}`} />)}</div> : null}</div>
            <div className="browse-detail-copy"><p className="eyebrow"><span>✦</span> {selected.featured ? selected.featureLabel : selected.intention}</p><h2 id="browse-detail-title">{selected.nickname}, {selected.age}</h2><small>{selected.faculty}<br />{selected.program}</small><blockquote>“{selected.bio}”</blockquote><div className="tag-row">{selected.interests.map((interest) => <span key={interest}>{interest}</span>)}</div>{selected.featured && selected.instagram ? <a className="featured-instagram" href={`https://instagram.com/${selected.instagram}`} target="_blank" rel="noreferrer">◎ @{selected.instagram}</a> : <><textarea value={message} maxLength={240} onChange={(event) => setMessage(event.target.value)} /><button className="primary-button" type="button" onClick={sendReply} disabled={sent[selected.id]}>{sent[selected.id] ? 'ส่งคำขอแล้ว ✓' : 'ส่งโปสการ์ดตอบกลับ'}</button></>}</div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
