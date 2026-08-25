import './env.js';

export const config = {
  port: Number(process.env.PORT ?? 4000),
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
  mongoUri: process.env.MONGODB_URI ?? '',
  jwtSecret: process.env.JWT_SECRET ?? 'development-only-change-me',
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
  ownerEmail: (process.env.OWNER_EMAIL ?? '').trim().toLowerCase(),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? '',
    apiKey: process.env.CLOUDINARY_API_KEY ?? '',
    apiSecret: process.env.CLOUDINARY_API_SECRET ?? '',
  },
};

export const isSsruEmail = (email: string) => {
  const normalized = email.trim().toLowerCase();
  const [, domain, extra] = normalized.split('@');
  return Boolean(normalized && domain === 'ssru.ac.th' && !extra);
};
