'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import AppHeader from '@/components/AppHeader';
import { FACULTIES, programsFor } from '@/lib/academics';
import { apiFetch } from '@/lib/api';
import { optimizeImageFile } from '@/lib/images';

const intentions = ['หาเพื่อน', 'หาคนคุย', 'หาความสัมพันธ์'] as const;

type ProfileForm = {
  nickname: string;
  age: number;
  faculty: string;
  program: string;
  intention: string;
  bio: string;
  interests: string;
  instagram: string;
};

type CurrentUser = {
  onboardingCompleted: boolean;
  nickname?: string;
  age?: number;
  faculty?: string;
  program?: string;
  intention?: string;
  bio?: string;
  interests?: string[];
  instagram?: string;
  images?: string[];
};

const emptyForm: ProfileForm = {
  nickname: '', age: 18, faculty: '', program: '', intention: 'หาคนคุย',
  bio: '', interests: '', instagram: '',
};

export default function OnboardingPage() {
  const router = useRouter();
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [editing, setEditing] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const newImagePreviews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  const allPreviews = [...existingImages, ...newImagePreviews].slice(0, 5);
  const programOptions = programsFor(form.faculty);

  useEffect(() => () => newImagePreviews.forEach((url) => URL.revokeObjectURL(url)), [newImagePreviews]);

  useEffect(() => {
    apiFetch<{ user: CurrentUser }>('/api/auth/me')
      .then(({ user }) => {
        if (!user.onboardingCompleted) return;
        setEditing(true);
        setForm({
          nickname: user.nickname ?? '', age: user.age ?? 18, faculty: user.faculty ?? '',
          program: user.program ?? '', intention: user.intention ?? 'หาคนคุย',
          bio: user.bio ?? '', interests: (user.interests ?? []).join(', '), instagram: user.instagram ?? '',
        });
        setExistingImages((user.images ?? []).slice(0, 5));
      })
      .catch(() => router.push('/signin'))
      .finally(() => setLoadingProfile(false));
  }, [router]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      setSaving(true); setError(''); setSaved(false);
      let uploadedImages: string[] = [];
      if (files.length) {
        const payload = new FormData();
        const optimizedFiles = await Promise.all(files.map(optimizeImageFile));
        optimizedFiles.forEach((file) => payload.append('images', file));
        uploadedImages = (await apiFetch<{ images: string[] }>('/api/uploads', { method: 'POST', body: payload })).images;
      }
      const result = await apiFetch<{ next: string }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...form,
          age: Number(form.age),
          interests: form.interests.split(',').map((value) => value.trim()).filter(Boolean).slice(0, 5),
          instagram: form.instagram.replace(/^@/, ''),
          images: [...existingImages, ...uploadedImages].slice(0, 5),
        }),
      });
      if (editing) {
        setExistingImages([...existingImages, ...uploadedImages].slice(0, 5));
        setFiles([]); setSaved(true);
      } else {
        router.push(result.next);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'บันทึกโปสการ์ดไม่สำเร็จ');
    } finally { setSaving(false); }
  };

  const removeImage = (imageIndex: number) => {
    if (imageIndex < existingImages.length) {
      setExistingImages((images) => images.filter((_, index) => index !== imageIndex));
    } else {
      const fileIndex = imageIndex - existingImages.length;
      setFiles((currentFiles) => currentFiles.filter((_, index) => index !== fileIndex));
    }
  };

  return (
    <main className="member-page">
      <AppHeader current="profile" />
      <div className="onboarding-heading">
        <p className="eyebrow"><span>✦</span> {editing ? 'กลับมาแก้ได้ตลอด' : 'ขั้นตอนสุดท้ายก่อนเริ่ม'}</p>
        <h1>{editing ? 'ตั้งค่าโปสการ์ดของคุณ' : 'เขียนโปสการ์ดของคุณ'}</h1>
        <p>เลือกคณะและสาขาตามข้อมูล SSRU เพื่อให้คนที่กำลังมองหาใครบางคนแบบคุณค้นพบได้ง่ายขึ้น</p>
      </div>
      <div className="onboarding-grid">
        <form className="profile-form" onSubmit={submit}>
          {loadingProfile ? <div className="profile-loading">กำลังโหลดข้อมูลโปรไฟล์…</div> : null}
          <div className="field-row">
            <label><span>ชื่อเล่น *</span><input value={form.nickname} maxLength={24} onChange={(event) => setForm({ ...form, nickname: event.target.value })} required /></label>
            <label><span>อายุ *</span><input type="number" min={18} max={35} value={form.age} onChange={(event) => setForm({ ...form, age: Number(event.target.value) })} required /></label>
          </div>
          <div className="field-row">
            <label><span>คณะ / วิทยาลัย *</span><select value={form.faculty} onChange={(event) => setForm({ ...form, faculty: event.target.value, program: '' })} required><option value="">เลือกคณะหรือวิทยาลัย</option>{form.faculty && !FACULTIES.some((faculty) => faculty === form.faculty) ? <option value={form.faculty}>{form.faculty}</option> : null}{FACULTIES.map((faculty) => <option value={faculty} key={faculty}>{faculty}</option>)}</select></label>
            <label><span>สาขา *</span><select value={form.program} onChange={(event) => setForm({ ...form, program: event.target.value })} disabled={!form.faculty} required><option value="">{form.faculty ? 'เลือกสาขา' : 'เลือกคณะก่อน'}</option>{form.program && !programOptions.some((program) => program === form.program) ? <option value={form.program}>{form.program}</option> : null}{programOptions.map((program) => <option value={program} key={program}>{program}</option>)}</select></label>
          </div>
          <fieldset><legend>มาที่นี่เพื่อ *</legend><div className="choice-group">{intentions.map((item) => <button type="button" className={form.intention === item ? 'is-selected' : ''} onClick={() => setForm({ ...form, intention: item })} key={item}>{item}</button>)}</div></fieldset>
          <label><span>เขียนถึงใครบางคน *</span><textarea minLength={10} maxLength={240} value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} placeholder="เล่าให้เขารู้จักคุณใน 2–3 ประโยค" required /></label>
          <label><span>ความสนใจ 1–5 อย่าง *</span><input value={form.interests} onChange={(event) => setForm({ ...form, interests: event.target.value })} placeholder="ดนตรี, คาเฟ่, วิ่ง" required /></label>
          <label><span>Instagram (จะเปิดเมื่อคุณตอบรับเท่านั้น)</span><input value={form.instagram} onChange={(event) => setForm({ ...form, instagram: event.target.value })} placeholder="@username" /></label>
          <label className="upload-field"><span>รูปภาพสูงสุด 5 รูป ({allPreviews.length}/5)</span><input type="file" accept="image/*" multiple disabled={allPreviews.length >= 5} onChange={(event) => { const selectedFiles = Array.from(event.target.files ?? []); setFiles((current) => [...current, ...selectedFiles].slice(0, 5 - existingImages.length)); event.currentTarget.value = ''; }} /><small>ระบบจะย่อรูปให้เหมาะกับมือถืออัตโนมัติ · เลือกเพิ่มทีละรอบได้ และกด × เพื่อลบรูป</small></label>
          {allPreviews.length ? <div className="profile-photo-list">{allPreviews.map((image, imageIndex) => <div key={`${image}-${imageIndex}`}><img src={image} alt={`รูปโปรไฟล์ ${imageIndex + 1}`} /><button type="button" onClick={() => removeImage(imageIndex)} aria-label={`ลบรูปที่ ${imageIndex + 1}`}>×</button><span>{imageIndex + 1}</span></div>)}</div> : null}
          {saved ? <p className="form-success" role="status">บันทึกการเปลี่ยนแปลงแล้ว ✓</p> : null}
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button className="primary-button" type="submit" disabled={saving || loadingProfile}>{saving ? 'กำลังบันทึก…' : editing ? 'บันทึกการเปลี่ยนแปลง' : 'ส่งโปสการ์ดขึ้นผนัง'}</button>
        </form>
        <aside className="live-preview">
          <p>ตัวอย่างโปสการ์ดของคุณ</p>
          <article className="preview-postcard">
            <div className={`preview-image ${allPreviews[0] ? 'has-photo' : ''}`}>{allPreviews[0] ? <img className="postcard-photo--contain" src={allPreviews[0]} alt="ตัวอย่างรูปโปรไฟล์แบบเต็มภาพ" /> : <span>{form.nickname.slice(0, 1) || '♡'}</span>}</div>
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
