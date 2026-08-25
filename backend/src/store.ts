import mongoose from 'mongoose';
import dns from 'node:dns';
import { config } from './config.js';
import { MessageModel } from './models/Message.js';
import { PostcardModel } from './models/Postcard.js';
import { ReplyRequestModel } from './models/ReplyRequest.js';
import { ReportModel } from './models/Report.js';
import { UserModel } from './models/User.js';

export type ProfileInput = {
  nickname: string;
  age: number;
  faculty: string;
  program: string;
  intention: string;
  bio: string;
  interests: string[];
  instagram: string;
  images: string[];
};

type MemoryUser = ProfileInput & {
  email: string;
  role: 'member' | 'admin';
  onboardingCompleted: boolean;
  featuredSeen: boolean;
};

type MemoryPostcard = ProfileInput & {
  id: string;
  ownerEmail: string;
  featured: boolean;
  featureLabel: string;
  published: boolean;
};

type ReplyStatus = 'pending' | 'accepted' | 'declined';
type MemoryReply = {
  id: string;
  fromEmail: string;
  toPostcardId: string;
  message: string;
  status: ReplyStatus;
  createdAt: string;
  updatedAt: string;
};

type MemoryMessage = {
  id: string;
  conversationId: string;
  senderEmail: string;
  body: string;
  createdAt: string;
};

const mosCard: MemoryPostcard = {
  id: 'featured-mos',
  ownerEmail: 'featured.mos@ssru.ac.th',
  nickname: 'มอส',
  age: 22,
  faculty: 'คณะวิศวกรรมศาสตร์และเทคโนโลยีอุตสาหกรรม',
  program: 'วิศวกรรมคอมพิวเตอร์',
  intention: 'หาความสัมพันธ์',
  bio: 'ขอแนะนำเพื่อนเจ้าของเว็บคนแรก โสดมานานแล้ว อยากมีแฟน ตั้งใจพามาหาแฟน',
  interests: ['ดนตรี', 'ท่องเที่ยว', 'วิศวะคอม'],
  instagram: 'mo4_o_0',
  images: ['/mos/mos-01.jpg', '/mos/mos-02.jpg', '/mos/mos-03.jpg', '/mos/mos-04.jpg', '/mos/mos-05.jpg'],
  featured: true,
  featureLabel: 'เพื่อนคนแรกที่เจ้าของเว็บอยากแนะนำ',
  published: true,
};

const memory = {
  users: new Map<string, MemoryUser>(),
  postcards: [mosCard] as MemoryPostcard[],
  replies: [] as MemoryReply[],
  messages: [] as MemoryMessage[],
  reports: [] as Array<Record<string, unknown>>,
};

const deliveryImageUrl = (value: unknown) => {
  const url = String(value ?? '');
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) return url;
  return url.replace('/image/upload/', '/image/upload/c_limit,w_1600,q_auto:good,f_auto/');
};

const deliveryImages = (value: unknown) => Array.isArray(value) ? value.map(deliveryImageUrl).filter(Boolean) : [];

let mongoReady = false;

export async function connectStore() {
  if (!config.mongoUri) {
    console.warn('MONGODB_URI is not set; using temporary in-memory data.');
    return;
  }
  try {
    await mongoose.connect(config.mongoUri);
  } catch (error) {
    if (!(error instanceof Error) || !('code' in error) || error.code !== 'EBADRESP') throw error;
    await mongoose.disconnect().catch(() => undefined);
    dns.setServers(['1.1.1.1', '8.8.8.8']);
    await mongoose.connect(config.mongoUri);
  }
  mongoReady = true;
  await PostcardModel.updateOne(
    { ownerEmail: mosCard.ownerEmail },
    { $set: { ...mosCard, _id: undefined, id: undefined } },
    { upsert: true },
  );
}

export async function findOrCreateUser(email: string) {
  const normalized = email.toLowerCase();
  const role = normalized === config.ownerEmail ? 'admin' : 'member';
  if (mongoReady) {
    return UserModel.findOneAndUpdate(
      { email: normalized },
      { $setOnInsert: { email: normalized }, $set: { role } },
      { upsert: true, new: true },
    ).lean();
  }
  if (!memory.users.has(normalized)) {
    memory.users.set(normalized, {
      email: normalized, role, onboardingCompleted: false, featuredSeen: false,
      nickname: '', age: 18, faculty: '', program: '', intention: '', bio: '', interests: [], instagram: '', images: [],
    });
  }
  return memory.users.get(normalized)!;
}

export async function saveProfile(email: string, profile: ProfileInput) {
  const normalized = email.toLowerCase();
  if (mongoReady) {
    const user = await UserModel.findOneAndUpdate(
      { email: normalized },
      { $set: { ...profile, onboardingCompleted: true } },
      { new: true, upsert: true },
    ).lean();
    await PostcardModel.findOneAndUpdate(
      { ownerEmail: normalized },
      { $set: { ...profile, ownerEmail: normalized, featured: false, featureLabel: '', published: true } },
      { upsert: true, new: true },
    );
    return user;
  }
  const current = await findOrCreateUser(normalized) as MemoryUser;
  const updated = { ...current, ...profile, onboardingCompleted: true };
  memory.users.set(normalized, updated);
  const card = memory.postcards.find((item) => item.ownerEmail === normalized);
  const nextCard = { ...profile, id: card?.id ?? `pc-${Date.now()}`, ownerEmail: normalized, featured: false, featureLabel: '', published: true };
  memory.postcards = card ? memory.postcards.map((item) => item.ownerEmail === normalized ? nextCard : item) : [...memory.postcards, nextCard];
  return updated;
}

export async function getRandomPostcards(email: string, welcome: boolean) {
  const normalized = email.toLowerCase();
  let cards: Array<Record<string, unknown>>;
  if (mongoReady) {
    const rows = await PostcardModel.find({ published: true, ownerEmail: { $ne: normalized } }).lean();
    cards = rows.map((row) => ({ ...row, id: String(row._id), _id: undefined, images: deliveryImages(row.images), instagram: row.featured ? row.instagram : undefined, ownerEmail: undefined }));
    if (welcome) await UserModel.updateOne({ email: normalized }, { $set: { featuredSeen: true } });
  } else {
    cards = memory.postcards
      .filter((card) => card.published && card.ownerEmail !== normalized)
      .map(({ ownerEmail: _owner, ...card }) => ({ ...card, instagram: card.featured ? card.instagram : undefined }));
    const user = memory.users.get(normalized);
    if (welcome && user) user.featuredSeen = true;
  }
  const featured = cards.filter((card) => card.featured);
  const regular = cards.filter((card) => !card.featured).sort(() => Math.random() - 0.5);
  return welcome ? [...featured, ...regular] : [...regular, ...featured].slice(0, 12);
}

type SearchFilters = {
  faculty?: string;
  program?: string;
  intention?: string;
  query?: string;
  page: number;
  limit: number;
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function searchPostcards(email: string, filters: SearchFilters) {
  const normalized = email.toLowerCase();
  const page = Math.max(1, filters.page);
  const limit = Math.min(30, Math.max(1, filters.limit));
  const skip = (page - 1) * limit;

  if (mongoReady) {
    const query: Record<string, unknown> = { published: true, ownerEmail: { $ne: normalized } };
    if (filters.faculty) query.faculty = { $regex: `^${escapeRegex(filters.faculty)}$`, $options: 'i' };
    if (filters.program) query.program = { $regex: `^${escapeRegex(filters.program)}$`, $options: 'i' };
    if (filters.intention) query.intention = filters.intention;
    if (filters.query) {
      const pattern = { $regex: escapeRegex(filters.query), $options: 'i' };
      query.$or = [{ nickname: pattern }, { bio: pattern }, { interests: pattern }, { program: pattern }];
    }
    const [rows, total] = await Promise.all([
      PostcardModel.find(query).sort({ featured: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
      PostcardModel.countDocuments(query),
    ]);
    const cards = rows.map((row) => ({
      ...row,
      id: String(row._id),
      _id: undefined,
      images: deliveryImages(row.images),
      instagram: row.featured ? row.instagram : undefined,
      ownerEmail: undefined,
    }));
    return { cards, total, page, hasMore: skip + cards.length < total };
  }

  const needle = filters.query?.toLocaleLowerCase('th') ?? '';
  const filtered = memory.postcards.filter((card) => {
    if (!card.published || card.ownerEmail === normalized) return false;
    if (filters.faculty && card.faculty !== filters.faculty) return false;
    if (filters.program && card.program !== filters.program) return false;
    if (filters.intention && card.intention !== filters.intention) return false;
    if (needle) {
      const haystack = [card.nickname, card.bio, card.program, ...card.interests].join(' ').toLocaleLowerCase('th');
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });
  const cards = filtered.slice(skip, skip + limit).map(({ ownerEmail: _owner, ...card }) => ({
    ...card,
    instagram: card.featured ? card.instagram : undefined,
  }));
  return { cards, total: filtered.length, page, hasMore: skip + cards.length < filtered.length };
}

export async function createReply(fromEmail: string, toPostcardId: string, message: string) {
  const normalized = fromEmail.toLowerCase();
  if (mongoReady) {
    const target = await PostcardModel.findById(toPostcardId).lean();
    if (!target?.published) throw Object.assign(new Error('ไม่พบโปสการ์ดนี้'), { status: 404 });
    if (target.ownerEmail === normalized) throw Object.assign(new Error('ส่งคำขอหาโปสการ์ดตัวเองไม่ได้'), { status: 400 });
    const existing = await ReplyRequestModel.findOne({ fromEmail: normalized, toPostcardId }).lean();
    if (existing) throw Object.assign(new Error('ส่งคำขอไปแล้ว'), { status: 409 });
    return ReplyRequestModel.create({ fromEmail: normalized, toPostcardId, message });
  }
  const target = memory.postcards.find((card) => card.id === toPostcardId && card.published);
  if (!target) throw Object.assign(new Error('ไม่พบโปสการ์ดนี้'), { status: 404 });
  if (target.ownerEmail === normalized) throw Object.assign(new Error('ส่งคำขอหาโปสการ์ดตัวเองไม่ได้'), { status: 400 });
  const existing = memory.replies.find((item) => item.fromEmail === fromEmail && item.toPostcardId === toPostcardId);
  if (existing) throw Object.assign(new Error('ส่งคำขอไปแล้ว'), { status: 409 });
  const now = new Date().toISOString();
  const reply: MemoryReply = { id: `reply-${Date.now()}`, fromEmail: normalized, toPostcardId, message, status: 'pending', createdAt: now, updatedAt: now };
  memory.replies.push(reply);
  return reply;
}

const publicPeer = (card: Record<string, unknown> | MemoryPostcard | null | undefined, includeInstagram: boolean) => {
  if (!card) return null;
  return {
    nickname: String(card.nickname ?? 'สมาชิก SSRU'),
    age: Number(card.age ?? 18),
    faculty: String(card.faculty ?? ''),
    program: String(card.program ?? ''),
    intention: String(card.intention ?? ''),
    bio: String(card.bio ?? ''),
    interests: Array.isArray(card.interests) ? card.interests : [],
    images: deliveryImages(card.images),
    instagram: includeInstagram ? String(card.instagram ?? '') : '',
  };
};

export async function getInbox(email: string) {
  const normalized = email.toLowerCase();
  if (mongoReady) {
    const ownCard = await PostcardModel.findOne({ ownerEmail: normalized }).lean();
    const ownCardId = ownCard ? String(ownCard._id) : '';
    const [incomingRows, outgoingRows, conversationRows] = await Promise.all([
      ownCardId ? ReplyRequestModel.find({ toPostcardId: ownCardId, status: 'pending' }).sort({ createdAt: -1 }).lean() : [],
      ReplyRequestModel.find({ fromEmail: normalized, status: 'pending' }).sort({ createdAt: -1 }).lean(),
      ReplyRequestModel.find({ status: 'accepted', $or: [{ fromEmail: normalized }, ...(ownCardId ? [{ toPostcardId: ownCardId }] : [])] }).sort({ updatedAt: -1 }).lean(),
    ]);

    const incoming = (await Promise.all(incomingRows.map(async (request) => {
      const senderCard = await PostcardModel.findOne({ ownerEmail: request.fromEmail }).lean();
      return { id: String(request._id), message: request.message, createdAt: request.createdAt, peer: publicPeer(senderCard as Record<string, unknown>, false) };
    }))).filter((item) => item.peer);

    const outgoing = (await Promise.all(outgoingRows.map(async (request) => {
      const targetCard = await PostcardModel.findById(request.toPostcardId).lean();
      return { id: String(request._id), message: request.message, createdAt: request.createdAt, peer: publicPeer(targetCard as Record<string, unknown>, false) };
    }))).filter((item) => item.peer);

    const conversations = (await Promise.all(conversationRows.map(async (request) => {
      const isSender = request.fromEmail === normalized;
      const peerCard = isSender
        ? await PostcardModel.findById(request.toPostcardId).lean()
        : await PostcardModel.findOne({ ownerEmail: request.fromEmail }).lean();
      const latest = await MessageModel.findOne({ conversationId: String(request._id) }).sort({ createdAt: -1 }).lean();
      return {
        id: String(request._id),
        peer: publicPeer(peerCard as Record<string, unknown>, true),
        lastMessage: latest?.body ?? request.message,
        updatedAt: latest?.createdAt ?? request.updatedAt ?? request.createdAt,
      };
    }))).filter((item) => item.peer);

    return { incoming, outgoing, conversations };
  }

  const ownCard = memory.postcards.find((card) => card.ownerEmail === normalized);
  const incoming = memory.replies
    .filter((request) => request.toPostcardId === ownCard?.id && request.status === 'pending')
    .map((request) => ({ ...request, peer: publicPeer(memory.postcards.find((card) => card.ownerEmail === request.fromEmail), false) }))
    .filter((item) => item.peer)
    .reverse();
  const outgoing = memory.replies
    .filter((request) => request.fromEmail === normalized && request.status === 'pending')
    .map((request) => ({ ...request, peer: publicPeer(memory.postcards.find((card) => card.id === request.toPostcardId), false) }))
    .filter((item) => item.peer)
    .reverse();
  const conversations = memory.replies
    .filter((request) => request.status === 'accepted' && (request.fromEmail === normalized || request.toPostcardId === ownCard?.id))
    .map((request) => {
      const peerCard = request.fromEmail === normalized
        ? memory.postcards.find((card) => card.id === request.toPostcardId)
        : memory.postcards.find((card) => card.ownerEmail === request.fromEmail);
      const latest = memory.messages.filter((item) => item.conversationId === request.id).at(-1);
      return { id: request.id, peer: publicPeer(peerCard, true), lastMessage: latest?.body ?? request.message, updatedAt: latest?.createdAt ?? request.updatedAt };
    })
    .filter((item) => item.peer)
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  return { incoming, outgoing, conversations };
}

export async function respondToReply(email: string, requestId: string, action: 'accept' | 'decline') {
  const normalized = email.toLowerCase();
  const status: ReplyStatus = action === 'accept' ? 'accepted' : 'declined';
  if (mongoReady) {
    const request = await ReplyRequestModel.findById(requestId);
    if (!request) throw Object.assign(new Error('ไม่พบคำขอนี้'), { status: 404 });
    const target = await PostcardModel.findById(request.toPostcardId).lean();
    if (!target || target.ownerEmail !== normalized) throw Object.assign(new Error('คุณไม่มีสิทธิ์ตอบคำขอนี้'), { status: 403 });
    if (request.status !== 'pending') throw Object.assign(new Error('คำขอนี้ได้รับการตอบแล้ว'), { status: 409 });
    request.status = status;
    await request.save();
    return { id: String(request._id), status: request.status };
  }
  const request = memory.replies.find((item) => item.id === requestId);
  if (!request) throw Object.assign(new Error('ไม่พบคำขอนี้'), { status: 404 });
  const target = memory.postcards.find((card) => card.id === request.toPostcardId);
  if (!target || target.ownerEmail !== normalized) throw Object.assign(new Error('คุณไม่มีสิทธิ์ตอบคำขอนี้'), { status: 403 });
  if (request.status !== 'pending') throw Object.assign(new Error('คำขอนี้ได้รับการตอบแล้ว'), { status: 409 });
  request.status = status;
  request.updatedAt = new Date().toISOString();
  return { id: request.id, status: request.status };
}

async function resolveMongoConversation(email: string, conversationId: string) {
  const normalized = email.toLowerCase();
  const request = await ReplyRequestModel.findById(conversationId).lean();
  if (!request || request.status !== 'accepted') throw Object.assign(new Error('ไม่พบบทสนทนานี้'), { status: 404 });
  const target = await PostcardModel.findById(request.toPostcardId).lean();
  if (!target) throw Object.assign(new Error('ไม่พบบทสนทนานี้'), { status: 404 });
  const isSender = request.fromEmail === normalized;
  if (!isSender && target.ownerEmail !== normalized) throw Object.assign(new Error('คุณไม่มีสิทธิ์ดูบทสนทนานี้'), { status: 403 });
  const peerCard = isSender ? target : await PostcardModel.findOne({ ownerEmail: request.fromEmail }).lean();
  return { request, peerCard, normalized };
}

const resolveMemoryConversation = (email: string, conversationId: string) => {
  const normalized = email.toLowerCase();
  const request = memory.replies.find((item) => item.id === conversationId && item.status === 'accepted');
  if (!request) throw Object.assign(new Error('ไม่พบบทสนทนานี้'), { status: 404 });
  const target = memory.postcards.find((card) => card.id === request.toPostcardId);
  if (!target) throw Object.assign(new Error('ไม่พบบทสนทนานี้'), { status: 404 });
  const isSender = request.fromEmail === normalized;
  if (!isSender && target.ownerEmail !== normalized) throw Object.assign(new Error('คุณไม่มีสิทธิ์ดูบทสนทนานี้'), { status: 403 });
  const peerCard = isSender ? target : memory.postcards.find((card) => card.ownerEmail === request.fromEmail);
  return { request, peerCard, normalized };
};

export async function getConversation(email: string, conversationId: string) {
  if (mongoReady) {
    const { request, peerCard, normalized } = await resolveMongoConversation(email, conversationId);
    const rows = await MessageModel.find({ conversationId }).sort({ createdAt: 1 }).lean();
    return {
      peer: publicPeer(peerCard as Record<string, unknown>, true),
      messages: [
        { id: `initial-${request._id}`, sender: request.fromEmail === normalized ? 'me' : 'them', body: request.message, createdAt: request.createdAt },
        ...rows.map((item) => ({ id: String(item._id), sender: item.senderEmail === normalized ? 'me' : 'them', body: item.body, createdAt: item.createdAt })),
      ],
    };
  }
  const { request, peerCard, normalized } = resolveMemoryConversation(email, conversationId);
  return {
    peer: publicPeer(peerCard, true),
    messages: [
      { id: `initial-${request.id}`, sender: request.fromEmail === normalized ? 'me' : 'them', body: request.message, createdAt: request.createdAt },
      ...memory.messages.filter((item) => item.conversationId === conversationId).map((item) => ({ ...item, sender: item.senderEmail === normalized ? 'me' : 'them' })),
    ],
  };
}

export async function sendConversationMessage(email: string, conversationId: string, body: string) {
  if (mongoReady) {
    const { normalized } = await resolveMongoConversation(email, conversationId);
    const message = await MessageModel.create({ conversationId, senderEmail: normalized, body });
    return { id: String(message._id), sender: 'me', body: message.body, createdAt: message.createdAt };
  }
  const { normalized } = resolveMemoryConversation(email, conversationId);
  const message: MemoryMessage = { id: `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`, conversationId, senderEmail: normalized, body, createdAt: new Date().toISOString() };
  memory.messages.push(message);
  return { ...message, sender: 'me' };
}

export async function createReport(reporterEmail: string, postcardId: string, reason: string, detail: string) {
  if (mongoReady) return ReportModel.create({ reporterEmail, postcardId, reason, detail });
  const report = { id: `report-${Date.now()}`, reporterEmail, postcardId, reason, detail, status: 'open', createdAt: new Date().toISOString() };
  memory.reports.push(report);
  return report;
}

export async function listReports() {
  if (mongoReady) return ReportModel.find().sort({ createdAt: -1 }).lean();
  return [...memory.reports].reverse();
}
