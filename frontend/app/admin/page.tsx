'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AppHeader from '@/components/AppHeader';
import { apiFetch } from '@/lib/api';

type Report = { _id?: string; id?: string; postcardId: string; reason: string; detail: string; status: string; createdAt: string };

export default function AdminPage() {
  const router = useRouter();
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    apiFetch<{ user: { role: 'member' | 'admin' } }>('/api/auth/me')
      .then(({ user }) => {
        if (user.role !== 'admin') { router.replace('/discover'); return; }
        apiFetch<{ reports: Report[] }>('/api/admin/reports')
          .then((result) => setReports(result.reports))
          .catch((reason) => setError(reason.message));
      })
      .catch(() => router.replace('/signin'));
  }, [router]);
  return (
    <main className="member-page admin-page">
      <AppHeader current="admin" />
      <section className="admin-heading"><p className="eyebrow"><span>✦</span> เฉพาะบัญชีเจ้าของเว็บ</p><h1>รายการที่รอตรวจสอบ</h1><p>แอดมินทำงานเฉพาะเคสที่สมาชิกส่งรายงานเข้ามา</p></section>
      {error ? <div className="admin-empty"><strong>ไม่สามารถเปิดหน้าผู้ดูแล</strong><p>{error}</p></div> : reports.length ? <div className="report-list">{reports.map((report) => <article key={report._id ?? report.id}><div><strong>{report.reason}</strong><p>โปสการ์ด {report.postcardId}</p>{report.detail ? <small>{report.detail}</small> : null}</div><span>{report.status}</span><button type="button">เปิดเคส</button></article>)}</div> : <div className="admin-empty"><strong>ยังไม่มีรายการรายงาน</strong><p>เมื่อมีเคสใหม่ ระบบจะแสดงที่นี่</p></div>}
    </main>
  );
}
