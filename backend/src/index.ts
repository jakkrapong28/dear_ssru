import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { OAuth2Client } from 'google-auth-library';
import multer from 'multer';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { v2 as cloudinary } from 'cloudinary';
import { z } from 'zod';
import { config, isSsruEmail } from './config.js';
import { issueSession, requireAdmin, requireAuth, type AuthenticatedRequest } from './middleware/auth.js';
import { connectStore, createReply, createReport, findOrCreateUser, getConversation, getInbox, getRandomPostcards, listReports, respondToReply, saveProfile, searchPostcards, sendConversationMessage } from './store.js';

const app = express();
app.set('trust proxy', 1);
const googleClient = new OAuth2Client(config.googleClientId || undefined);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 6 * 1024 * 1024, files: 5 }, fileFilter: (_req, file, cb) => cb(null, file.mimetype.startsWith('image/')) });

app.use(cors({ origin: config.webOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/uploads', express.static(path.resolve('uploads')));

const asyncRoute = (handler: (req: AuthenticatedRequest, res: express.Response) => Promise<unknown>) =>
  (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) => Promise.resolve(handler(req, res)).catch(next);

app.get('/health', (_req, res) => res.json({ ok: true, service: 'dear-ssru-api' }));

app.post('/api/auth/google', asyncRoute(async (req, res) => {
  if (!config.googleClientId) return res.status(503).json({ error: 'ยังไม่ได้ตั้งค่า Google Client ID' });
  const credential = z.object({ credential: z.string().min(20) }).parse(req.body).credential;
  const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: config.googleClientId });
  const payload = ticket.getPayload();
  if (!payload?.email || !payload.email_verified || payload.hd?.toLowerCase() !== 'ssru.ac.th' || !isSsruEmail(payload.email)) {
    return res.status(403).json({ error: 'รับเฉพาะอีเมล @ssru.ac.th ที่ยืนยันแล้ว' });
  }
  const user = await findOrCreateUser(payload.email);
  issueSession(res, { email: payload.email.toLowerCase(), role: user.role });
  return res.json({ user });
}));

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie('dear_ssru_session');
  res.status(204).end();
});

app.get('/api/auth/me', requireAuth, asyncRoute(async (req, res) => {
  const user = await findOrCreateUser(req.session!.email);
  return res.json({ user });
}));

const profileSchema = z.object({
  nickname: z.string().trim().min(1).max(24),
  age: z.number().int().min(18).max(35),
  faculty: z.string().trim().min(1).max(100),
  program: z.string().trim().min(1).max(120),
  intention: z.enum(['หาเพื่อน', 'หาคนคุย', 'หาความสัมพันธ์']),
  bio: z.string().trim().min(10).max(240),
  interests: z.array(z.string().trim().min(1).max(30)).min(1).max(5),
  instagram: z.string().trim().max(60),
  images: z.array(z.string().min(1)).max(5),
});

app.put('/api/profile', requireAuth, asyncRoute(async (req, res) => {
  const profile = profileSchema.parse(req.body);
  const user = await saveProfile(req.session!.email, profile);
  return res.json({ user, next: '/discover?welcome=1' });
}));

app.get('/api/postcards/random', requireAuth, asyncRoute(async (req, res) => {
  const cards = await getRandomPostcards(req.session!.email, req.query.welcome === '1');
  return res.json({ cards });
}));

app.get('/api/postcards/search', requireAuth, asyncRoute(async (req, res) => {
  const input = z.object({
    faculty: z.string().trim().max(100).optional(),
    program: z.string().trim().max(120).optional(),
    intention: z.enum(['หาเพื่อน', 'หาคนคุย', 'หาความสัมพันธ์']).optional(),
    q: z.string().trim().max(80).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(30).default(18),
  }).parse(req.query);
  return res.json(await searchPostcards(req.session!.email, {
    faculty: input.faculty,
    program: input.program,
    intention: input.intention,
    query: input.q,
    page: input.page,
    limit: input.limit,
  }));
}));

app.post('/api/replies', requireAuth, asyncRoute(async (req, res) => {
  const input = z.object({ postcardId: z.string().min(1), message: z.string().trim().min(1).max(240) }).parse(req.body);
  const reply = await createReply(req.session!.email, input.postcardId, input.message);
  return res.status(201).json({ reply });
}));

app.get('/api/inbox', requireAuth, asyncRoute(async (req, res) => {
  return res.json(await getInbox(req.session!.email));
}));

app.post('/api/replies/:requestId/respond', requireAuth, asyncRoute(async (req, res) => {
  const params = z.object({ requestId: z.string().min(1) }).parse(req.params);
  const input = z.object({ action: z.enum(['accept', 'decline']) }).parse(req.body);
  return res.json({ reply: await respondToReply(req.session!.email, params.requestId, input.action) });
}));

app.get('/api/conversations/:conversationId', requireAuth, asyncRoute(async (req, res) => {
  const params = z.object({ conversationId: z.string().min(1) }).parse(req.params);
  return res.json(await getConversation(req.session!.email, params.conversationId));
}));

app.post('/api/conversations/:conversationId/messages', requireAuth, asyncRoute(async (req, res) => {
  const params = z.object({ conversationId: z.string().min(1) }).parse(req.params);
  const input = z.object({ body: z.string().trim().min(1).max(1000) }).parse(req.body);
  return res.status(201).json({ message: await sendConversationMessage(req.session!.email, params.conversationId, input.body) });
}));

app.post('/api/reports', requireAuth, asyncRoute(async (req, res) => {
  const input = z.object({ postcardId: z.string().min(1), reason: z.string().min(1).max(80), detail: z.string().max(500).default('') }).parse(req.body);
  const report = await createReport(req.session!.email, input.postcardId, input.reason, input.detail);
  return res.status(201).json({ report });
}));

app.get('/api/admin/reports', requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  return res.json({ reports: await listReports() });
}));

app.post('/api/uploads', requireAuth, upload.array('images', 5), asyncRoute(async (req, res) => {
  const files = (req.files ?? []) as Express.Multer.File[];
  if (!files.length) return res.status(400).json({ error: 'กรุณาเลือกรูปภาพ' });
  const hasCloudinary = config.cloudinary.cloudName && config.cloudinary.apiKey && config.cloudinary.apiSecret;
  if (hasCloudinary) {
    cloudinary.config({
      cloud_name: config.cloudinary.cloudName,
      api_key: config.cloudinary.apiKey,
      api_secret: config.cloudinary.apiSecret,
      secure: true,
    });
    const images = await Promise.all(files.map((file) => new Promise<string>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'dear-ssru', resource_type: 'image' },
        (error, result) => {
          if (error || !result) {
            console.error('Cloudinary upload failed', error);
            reject(new Error('อัปโหลดรูปไม่สำเร็จ กรุณาลองใหม่อีกครั้ง'));
            return;
          }
          resolve(result.secure_url);
        },
      );
      stream.end(file.buffer);
    })));
    return res.status(201).json({ images });
  }
  const uploadDir = path.resolve('uploads');
  await mkdir(uploadDir, { recursive: true });
  const images: string[] = [];
  for (const file of files) {
    const extension = file.mimetype.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
    await writeFile(path.join(uploadDir, filename), file.buffer);
    images.push(`http://localhost:${config.port}/uploads/${filename}`);
  }
  return res.status(201).json({ images });
}));

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof z.ZodError) return res.status(400).json({ error: 'ข้อมูลไม่ครบหรือรูปแบบไม่ถูกต้อง', detail: error.flatten() });
  const message = error instanceof Error ? error.message : 'เกิดข้อผิดพลาดที่ไม่คาดคิด';
  const status = typeof error === 'object' && error && 'status' in error && typeof error.status === 'number' ? error.status : 500;
  console.error(error);
  return res.status(status).json({ error: message });
});

connectStore()
  .then(() => app.listen(config.port, () => console.log(`Dear SSRU API running at http://localhost:${config.port}`)))
  .catch((error) => { console.error('Unable to start API', error); process.exit(1); });
