import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Dear SSRU — โปสการ์ดจากคนในรั้วเดียวกัน',
  description: 'พื้นที่ทำความรู้จักเพื่อนใหม่ คนคุย และความสัมพันธ์สำหรับชาว SSRU',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
