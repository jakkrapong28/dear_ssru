'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

export default function AppHeader({ current }: { current?: 'discover' | 'browse' | 'inbox' | 'admin' | 'profile' }) {
  const router = useRouter();
  const [isOwner, setIsOwner] = useState(false);
  useEffect(() => {
    apiFetch<{ user: { role: 'member' | 'admin' } }>('/api/auth/me')
      .then(({ user }) => setIsOwner(user.role === 'admin'))
      .catch(() => setIsOwner(false));
  }, []);
  const logout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    router.push('/');
  };

  return (
    <header className="app-header">
      <a className="brand" href="/discover"><span className="brand-stamp" aria-hidden="true">♡</span><span>Dear SSRU</span></a>
      <nav className="app-nav" aria-label="เมนูสมาชิก">
        <a className={current === 'discover' ? 'is-current' : ''} href="/discover">ค้นพบ</a>
        <a className={current === 'browse' ? 'is-current' : ''} href="/browse">เลือกตามคณะ</a>
        <a className={current === 'inbox' ? 'is-current' : ''} href="/inbox">ข้อความ</a>
        <a className={current === 'profile' ? 'is-current' : ''} href="/onboarding">โปสการ์ดของฉัน</a>
        {isOwner ? <a className={current === 'admin' ? 'is-current' : ''} href="/admin">ผู้ดูแล</a> : null}
      </nav>
      <button className="text-action" type="button" onClick={logout}>ออกจากระบบ</button>
    </header>
  );
}
