'use client';

import Script from 'next/script';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: { client_id: string; callback: (result: { credential: string }) => void; hd?: string }) => void;
          renderButton: (element: HTMLElement, options: Record<string, string>) => void;
        };
      };
    };
  }
}

type AuthResponse = { user: { onboardingCompleted: boolean } };

export default function SignInPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';

  const continueWith = useCallback((result: AuthResponse) => router.push(result.user.onboardingCompleted ? '/discover' : '/onboarding'), [router]);

  const initGoogle = useCallback(() => {
    const target = document.getElementById('google-signin-target');
    if (!clientId || !target || !window.google) return;
    window.google.accounts.id.initialize({
      client_id: clientId,
      hd: 'ssru.ac.th',
      callback: async ({ credential }) => {
        try {
          continueWith(await apiFetch<AuthResponse>('/api/auth/google', { method: 'POST', body: JSON.stringify({ credential }) }));
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : 'เข้าสู่ระบบไม่สำเร็จ');
        }
      },
    });
    window.google.accounts.id.renderButton(target, { theme: 'outline', size: 'large', width: '320', text: 'continue_with' });
  }, [clientId, continueWith]);

  useEffect(() => { if (window.google) initGoogle(); }, [initGoogle]);

  return (
    <main className="auth-page">
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onLoad={initGoogle} />
      <Link className="brand auth-brand" href="/"><span className="brand-stamp" aria-hidden="true">♡</span><span>Dear SSRU</span></Link>
      <section className="auth-panel">
        <div className="auth-postmark" aria-hidden="true">SSRU<br />ONLY</div>
        <p className="eyebrow"><span>✦</span> ยืนยันว่าอยู่ในรั้วเดียวกัน</p>
        <h1>เข้าสู่พื้นที่โปสการ์ด</h1>
        <p>ใช้บัญชี Google ของมหาวิทยาลัย ระบบจะตรวจสอบโดเมนจาก token ฝั่งเซิร์ฟเวอร์</p>
        {clientId ? <div id="google-signin-target" className="google-target" aria-label="เข้าสู่ระบบด้วย Google" /> : null}
        {!clientId ? <p className="form-error" role="alert">ยังไม่ได้ตั้งค่า Google Client ID</p> : null}
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <small>รับเฉพาะอีเมลที่ลงท้าย @ssru.ac.th · อายุ 18 ปีขึ้นไป</small>
      </section>
    </main>
  );
}
