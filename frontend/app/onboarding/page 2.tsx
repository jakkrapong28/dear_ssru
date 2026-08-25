'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import AppHeader from '@/components/AppHeader';
import { apiFetch } from '@/lib/api';

const intentions = ['หาเพื่อน', 'หาคนคุย', 'หาความสัมพันธ์'] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const [form, setForm] = useState({ nickname: '', age: 18, faculty: '', program: '', intention: 'หาคนคุย', bio: '', interests: '', instagram: '' });
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      setSaving(true); setError('');
      let images: string[] = [];
      if (files.length) {
        const payload = new FormData();
        files.forEach((file) => payload.append('images', file));
        images = (await apiFetch<{ images: string[] }>('/api/uploads', { method: 'POST', body: payload })).images;
      }
      const result = await apiFetch<{ next: string }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...form,
          age: Number(form.age),
          interests: form.interests.split(',').map((value) => value.trim()).filter(Boolean).slice(0, 5),
          images,
        }),
      });
      router.push(result.next);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'บันทึกโปสการ์ดไม่สำเร็จ');
    } finally { setSaving(false); }
  };

  return (
    <main className="member-page">
      <AppHeader current="profile" />
      <div className="onboarding-heading"><p className="eyebrow"><span>✦</span> ขั้นตอนสุดท้ายก่อนเริ่ม</p><h1>เขียนโปสการ์ดของคุณ</h1><p>ข้อมูลที่กรอกตรงนี้คือสิ่งที่สมาชิกคนอื่นจะเห็น อีเมลจะถูกเก็บไว้ยืนยันบัญชีเท่านั้น</p></div>
      <div className="onboarding-grid">
        <form className="profile-form" onSubmit={submit}>
          <div className="field-row">
            <label><span>ชื่อเล่น *</span><input value={form.nickname} maxLength={24} onChange={(event) => setForm({ ...form, nickname: event.target.value })} required /></label>
            <label><span>อายุ *</span><input type="number" min={18} max={35} value={form.age} onChange={(event) => setForm({ ...form, age: Number(event.target.value) })} required /></label>
          </div>
          <div className="field-row">
            <label><span>คณะ</span><input value={form.faculty} onChange={(event) => setForm({ ...form, faculty: event.target.value })} /></label>
            <label><span>สาขา</span><input value={form.program} onChange={(event) => setForm({ ...form, program: event.target.value })} /></label>
          </div>
          <fieldset><legend>มาที่นี่เพื่อ *</legend><div className="choice-group">{intentions.map((item) => <button type="button" className={form.intention === item ? 'is-selected' : ''} onClick={() => setForm({ ...form, intention: item })} key={item}>{item}</button>)}</div></fieldset>
          <label><span>เขียนถึงใครบางคน *</span><textarea minLength={10} maxLength={240} value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} placeholder="เล่าให้เขารู้จักคุณใน 2–3 ประโยค" required /></label>
          <label><span>ความสนใจ 1–5 อย่าง *</span><input value={form.interests} onChange={(event) => setForm({ ...form, interests: event.target.value })} placeholder="ดนตรี, คาเฟ่, วิ่ง" required /></label>
          <label><span>Instagram (จะเปิดเมื่อคุณตอบรับเท่านั้น)</span><input value={form.instagram} onChange={(event) => setForm({ ...form, instagram: event.target.value })} placeholder="@username" /></label>
          <label className="upload-field"><span>รูปภาพสูงสุด 3 รูป</span><input type="file" accept="image/*" multiple onChange={(event) => setFiles(Array.from(event.target.files ?? []).slice(0, 3))} /><small>รูปละไม่เกิน 6 MB · ใช้ Cloudinary เมื่อขึ้นระบบจริง</small></label>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button className="primary-button" type="submit" disabled={saving}>{saving ? 'กำลังส่งโปสการ์ด…' : 'ส่งโปสการ์ดขึ้นผนัง'}</button>
        </form>
        <aside className="live-preview">
          <p>ตัวอย่างโปสการ์ดของคุณ</p>
          <article className="preview-postcard">
            <div className="preview-image">{previews[0] ? <img src={previews[0]} alt="ตัวอย่างรูปโปรไฟล์" /> : <span>{form.nickname.slice(0, 1) || '♡'}</span>}</div>
            <h2>{form.nickname || 'ชื่อเล่น'}, {form.age}</h2>
            <small>{[form.faculty, form.program, form.intention].filter(Boolean).join(' · ')}</small>
            <p>{form.bio || 'ข้อความแนะนำตัวของคุณจะปรากฏตรงนี้'}</p>
            <div className="tag-row">{form.interests.split(',').filter(Boolean).slice(0, 5).map((tag) => <span key={tag}>{tag.trim()}</span>)}</div>
          </article>
        </aside>
      </div>
    </main>
  );
}
