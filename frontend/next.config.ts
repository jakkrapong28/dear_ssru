import type { NextConfig } from 'next';

const backendUrl = (
  process.env.BACKEND_URL
  ?? process.env.NEXT_PUBLIC_API_URL
  ?? (process.env.VERCEL ? 'https://dear-ssru.onrender.com' : 'http://localhost:4000')
).replace(/\/$/, '');

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
