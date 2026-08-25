'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import AppHeader from '@/components/AppHeader';
import { apiFetch } from '@/lib/api';

type Peer = {
  nickname: string;
  age: number;
  faculty: string;
  program: string;
  intention: string;
  bio: string;
  interests: string[];
  images: string[];
  instagram: string;
};

type RequestItem = { id: string; message: string; createdAt: string; peer: Peer };
type ConversationItem = { id: string; peer: Peer; lastMessage: string; updatedAt: string };
type InboxResponse = { incoming: RequestItem[]; outgoing: RequestItem[]; conversations: ConversationItem[] };
type ChatMessage = { id: string; sender: 'me' | 'them'; body: string; createdAt: string };
type ConversationResponse = { peer: Peer; messages: ChatMessage[] };

const timeLabel = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date);
};

function PeerPhoto({ peer }: { peer: Peer }) {
  return <span className="inbox-avatar">{peer.images?.[0] ? <img src={peer.images[0]} alt="" loading="lazy" /> : peer.nickname.slice(0, 1)}</span>;
}

function PeerPostcardModal({ peer, onClose }: { peer: Peer; onClose: () => void }) {
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const previousPhoto = () => setPhotoIndex((current) => (current - 1 + peer.images.length) % peer.images.length);
  const nextPhoto = () => setPhotoIndex((current) => (current + 1) % peer.images.length);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="browse-detail-modal inbox-profile-modal" role="dialog" aria-modal="true" aria-labelledby="inbox-profile-title" onMouseDown={(event) => event.stopPropagation()}>
        <button className="modal-close" type="button" onClick={onClose} aria-label="ปิดโปสการ์ด">×</button>
        <div className="browse-detail-photo">
          {peer.images?.[photoIndex] ? <img src={peer.images[photoIndex]} alt={`${peer.nickname} รูปที่ ${photoIndex + 1}`} decoding="async" /> : <span>{peer.nickname.slice(0, 1)}</span>}
          {peer.images.length > 1 ? <>
            <button className="photo-arrow photo-arrow--left" type="button" onClick={previousPhoto} aria-label="รูปก่อนหน้า">‹</button>
            <button className="photo-arrow photo-arrow--right" type="button" onClick={nextPhoto} aria-label="รูปถัดไป">›</button>
            <div className="photo-dots">{peer.images.map((_, index) => <button type="button" key={index} className={photoIndex === index ? 'is-current' : ''} onClick={() => setPhotoIndex(index)} aria-label={`ดูรูปที่ ${index + 1}`} />)}</div>
          </> : null}
        </div>
        <div className="browse-detail-copy">
          <p className="eyebrow"><span>✦</span> โปสการ์ดจากบทสนทนา</p>
          <h2 id="inbox-profile-title">{peer.nickname}, {peer.age}</h2>
          <small>{peer.faculty}<br />{peer.program}<br />กำลังมองหา: {peer.intention}</small>
          <blockquote>“{peer.bio}”</blockquote>
          <div className="tag-row">{peer.interests.map((interest) => <span key={interest}>{interest}</span>)}</div>
          {peer.instagram ? <a className="featured-instagram" href={`https://instagram.com/${peer.instagram}`} target="_blank" rel="noreferrer">◎ @{peer.instagram}</a> : <span className="profile-no-instagram">ไม่ได้ใส่ Instagram</span>}
        </div>
      </section>
    </div>
  );
}

export default function InboxPage() {
  const [inbox, setInbox] = useState<InboxResponse>({ incoming: [], outgoing: [], conversations: [] });
  const [activeId, setActiveId] = useState('');
  const [chat, setChat] = useState<ConversationResponse | null>(null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [workingId, setWorkingId] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [profilePeer, setProfilePeer] = useState<Peer | null>(null);
  const messageEnd = useRef<HTMLDivElement | null>(null);
  const inboxRequestActive = useRef(false);
  const conversationRequests = useRef(new Set<string>());

  const loadInbox = useCallback(async (silent = false) => {
    if (inboxRequestActive.current || (silent && document.visibilityState === 'hidden')) return;
    try {
      inboxRequestActive.current = true;
      if (!silent) setLoading(true);
      const result = await apiFetch<InboxResponse>('/api/inbox');
      setInbox(result);
      setActiveId((current) => current || result.conversations[0]?.id || '');
    } catch (reason) {
      if (!silent) setError(reason instanceof Error ? reason.message : 'โหลดกล่องข้อความไม่สำเร็จ');
    } finally { inboxRequestActive.current = false; if (!silent) setLoading(false); }
  }, []);

  const loadConversation = useCallback(async (conversationId: string, silent = false) => {
    if (!conversationId || conversationRequests.current.has(conversationId) || (silent && document.visibilityState === 'hidden')) return;
    try {
      conversationRequests.current.add(conversationId);
      if (!silent) setChatLoading(true);
      const result = await apiFetch<ConversationResponse>(`/api/conversations/${conversationId}`);
      setChat(result);
    } catch (reason) {
      if (!silent) setError(reason instanceof Error ? reason.message : 'โหลดบทสนทนาไม่สำเร็จ');
    } finally { conversationRequests.current.delete(conversationId); if (!silent) setChatLoading(false); }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => loadInbox(), 0);
    const timer = window.setInterval(() => loadInbox(true), 12000);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); };
  }, [loadInbox]);

  useEffect(() => {
    if (!activeId) return;
    const initial = window.setTimeout(() => loadConversation(activeId), 0);
    const timer = window.setInterval(() => loadConversation(activeId, true), 6000);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); };
  }, [activeId, loadConversation]);

  useEffect(() => { messageEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [chat?.messages.length]);

  const respond = async (requestId: string, action: 'accept' | 'decline') => {
    try {
      setWorkingId(requestId); setError('');
      await apiFetch(`/api/replies/${requestId}/respond`, { method: 'POST', body: JSON.stringify({ action }) });
      await loadInbox(true);
      if (action === 'accept') setActiveId(requestId);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ตอบคำขอไม่สำเร็จ');
    } finally { setWorkingId(''); }
  };

  const sendMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    const body = draft.trim();
    if (!activeId || !body) return;
    try {
      setSending(true); setError('');
      const result = await apiFetch<{ message: ChatMessage }>(`/api/conversations/${activeId}/messages`, { method: 'POST', body: JSON.stringify({ body }) });
      setChat((current) => current ? { ...current, messages: [...current.messages, result.message] } : current);
      setDraft('');
      loadInbox(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ส่งข้อความไม่สำเร็จ');
    } finally { setSending(false); }
  };

  return (
    <main className="member-page inbox-page">
      <AppHeader current="inbox" />
      <section className="inbox-heading">
        <div><p className="eyebrow"><span>✦</span> เริ่มจากคำขอที่สบายใจ</p><h1>กล่องข้อความของคุณ</h1><p>อ่านข้อความแรกก่อนตอบรับ เมื่อรับแล้วจึงคุยกันต่อและเห็น Instagram ที่อีกฝ่ายเลือกใส่ไว้</p></div>
        {inbox.incoming.length ? <span className="inbox-count">{inbox.incoming.length} คำขอใหม่</span> : null}
      </section>
      {error ? <p className="form-error inbox-error" role="alert">{error}</p> : null}

      <section className="inbox-shell">
        <aside className="inbox-sidebar">
          <div className="inbox-sidebar-title"><h2>ข้อความ</h2><span>{inbox.conversations.length}</span></div>

          {inbox.incoming.length ? <section className="request-section"><h3>คำขอที่ได้รับ</h3>{inbox.incoming.map((request) => <article className="request-card" key={request.id}><div className="request-person"><PeerPhoto peer={request.peer} /><div><strong>{request.peer.nickname}, {request.peer.age}</strong><small>{request.peer.program || request.peer.faculty}</small></div></div><blockquote>“{request.message}”</blockquote><div className="request-actions"><button type="button" onClick={() => respond(request.id, 'decline')} disabled={workingId === request.id}>ไว้ก่อน</button><button type="button" onClick={() => respond(request.id, 'accept')} disabled={workingId === request.id}>{workingId === request.id ? 'กำลังบันทึก…' : 'ตอบรับ'}</button></div></article>)}</section> : null}

          <section className="conversation-section"><h3>บทสนทนา</h3>{inbox.conversations.map((conversation) => <button className={`conversation-row ${activeId === conversation.id ? 'is-active' : ''}`} type="button" onClick={() => setActiveId(conversation.id)} key={conversation.id}><PeerPhoto peer={conversation.peer} /><span><strong>{conversation.peer.nickname}</strong><small>{conversation.lastMessage}</small></span><time>{timeLabel(conversation.updatedAt)}</time></button>)}{!loading && !inbox.conversations.length ? <p className="inbox-list-empty">เมื่อมีคนตอบรับ บทสนทนาจะอยู่ตรงนี้</p> : null}</section>

          {inbox.outgoing.length ? <section className="outgoing-section"><h3>กำลังรอคำตอบ</h3>{inbox.outgoing.map((request) => <div className="outgoing-row" key={request.id}><PeerPhoto peer={request.peer} /><span><strong>{request.peer.nickname}</strong><small>ส่งคำขอแล้ว · รออีกฝ่ายตอบรับ</small></span></div>)}</section> : null}
        </aside>

        <section className="chat-panel">
          {chatLoading && !chat ? <div className="chat-empty">กำลังเปิดบทสนทนา…</div> : chat ? <>
            <header className="chat-header"><button className="chat-peer-profile" type="button" onClick={() => setProfilePeer(chat.peer)} aria-label={`ดูโปสการ์ดของ ${chat.peer.nickname}`}><PeerPhoto peer={chat.peer} /><span><h2>{chat.peer.nickname}, {chat.peer.age}</h2><p>{chat.peer.program || chat.peer.faculty}</p><small>ดูโปสการ์ด</small></span></button>{chat.peer.instagram ? <a href={`https://instagram.com/${chat.peer.instagram}`} target="_blank" rel="noreferrer">◎ @{chat.peer.instagram}</a> : <span className="no-instagram">ไม่ได้ใส่ Instagram</span>}</header>
            <div className="message-list" aria-live="polite">{chat.messages.map((item) => <div className={`message-bubble ${item.sender === 'me' ? 'is-me' : 'is-them'}`} key={item.id}><p>{item.body}</p><time>{timeLabel(item.createdAt)}</time></div>)}<div ref={messageEnd} /></div>
            <form className="message-composer" onSubmit={sendMessage}><textarea value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={1000} placeholder={`เขียนข้อความถึง ${chat.peer.nickname}`} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} /><button type="submit" disabled={sending || !draft.trim()} aria-label="ส่งข้อความ">{sending ? '…' : '➤'}</button></form>
          </> : <div className="chat-empty"><span>✉</span><h2>{loading ? 'กำลังเปิดกล่องข้อความ…' : 'เลือกบทสนทนาเพื่อเริ่มคุย'}</h2><p>{inbox.incoming.length ? 'หรืออ่านคำขอด้านซ้ายแล้วเลือกตอบรับก่อน' : 'ส่งโปสการ์ดตอบกลับจากหน้าค้นพบเพื่อเริ่มทำความรู้จัก'}</p></div>}
        </section>
      </section>
      {profilePeer ? <PeerPostcardModal peer={profilePeer} onClose={() => setProfilePeer(null)} /> : null}
    </main>
  );
}
