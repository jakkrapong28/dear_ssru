# Dear SSRU

A campus-exclusive social postcard web application built for Suan Sunandha Rajabhat University (`@ssru.ac.th`) students to create profile postcards, discover peers, send conversation requests, and chat safely.

## Overview

Dear SSRU combines a Next.js App Router frontend with an Express + TypeScript REST API, MongoDB persistence, Google Identity Services authentication, and Cloudinary media optimization. The platform is designed with privacy-first interaction flows: students must authenticate with a verified `@ssru.ac.th` Google account, and personal social handles (Instagram) remain hidden during discovery until both users mutually accept a conversation request.

## Key Features

- **University-Only Authentication** — Sign in via Google Identity Services with server-side ID token verification (`google-auth-library`), enforcing verified `@ssru.ac.th` hosted domain (`hd`) checks and issuing `HttpOnly`, `SameSite=Lax` JWT session cookies.
- **Same-Origin API Proxy** — Next.js `rewrites()` proxies `/api/*` requests to the Express backend so secure cookies work reliably across mobile browsers (Safari / Chrome iOS & Android) without third-party cookie issues.
- **Postcard Profiles & Onboarding** — Multi-photo profile creation with faculty, program, intention (`หาเพื่อน`, `หาคนคุย`, `หาความสัมพันธ์`), interests, and bio, validated end-to-end with Zod.
- **Client & Cloud Image Optimization** — Client-side Canvas compression converts and resizes uploads to WebP (`<= 1600px`, target `<= 900KB`) before uploading to Cloudinary with automatic responsive delivery transformations (`c_limit,w_1600,q_auto:good,f_auto`).
- **Discover & Browse** — Randomized postcard discovery feed alongside searchable, paginated directory filtering by faculty, program, intention, and keywords.
- **Consent-First Messaging (Inbox)** — First messages arrive as reply requests that recipients can accept or decline; direct messaging and Instagram handles unlock only after acceptance, with live inbox polling.
- **Safety & Admin Moderation** — In-app postcard reporting workflow with role-based access control (`requireAdmin`) restricted to the configured `OWNER_EMAIL`.
- **Zero-Config Local Fallback** — Automatically falls back to an in-memory store and local file uploads when `MONGODB_URI` or Cloudinary credentials are omitted during local development.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 16 (App Router, Turbopack), React 19, TypeScript, CSS |
| **Backend** | Node.js, Express 5, TypeScript, Zod, Multer |
| **Database** | MongoDB, Mongoose 9 (with in-memory dev fallback) |
| **Auth & Security** | Google Identity Services (`google-auth-library`), JWT (`jsonwebtoken`), `HttpOnly` cookies, CORS |
| **Media Storage** | Cloudinary (stream upload + CDN optimization), Client-side WebP compression |
| **Deployment** | Vercel (Frontend) + Render (Backend API via `render.yaml`) |

## Architecture

```text
Browser (Next.js App Router on Vercel)
  │
  ├── Google Identity Services (ID Token)
  └── /api/* (Next.js Rewrites — Same-Origin Cookie Proxy)
        │
        ▼
Express 5 REST API (TypeScript on Render)
  ├── Google ID Token Verification (@ssru.ac.th) & JWT Cookie Auth
  ├── Zod Request Validation & Multer Memory Uploads
  ├── MongoDB Atlas (Users, Postcards, ReplyRequests, Messages, Reports)
  └── Cloudinary CDN (Image Upload & Delivery)
```

## Project Structure

```text
dear-ssru/
├── frontend/
│   ├── app/
│   │   ├── page.tsx                  # Landing page
│   │   ├── signin/                   # Google Sign-In (@ssru.ac.th)
│   │   ├── onboarding/               # Create / edit postcard profile
│   │   ├── discover/                 # Randomized postcard discovery
│   │   ├── browse/                   # Filterable & paginated directory
│   │   ├── inbox/                    # Reply requests & direct messaging
│   │   ├── admin/                    # Owner-only report moderation
│   │   ├── community-guidelines/     # Community guidelines
│   │   └── privacy/                  # Privacy policy
│   ├── components/                   # Shared UI components
│   ├── lib/                          # API client, academic catalog, image optimizer
│   ├── next.config.ts                # Turbopack & /api rewrite proxy config
│   └── vercel.json                   # Vercel deployment config
├── backend/
│   └── src/
│       ├── index.ts                  # Express app, routes & error handling
│       ├── config.ts                 # Environment configuration & domain check
│       ├── middleware/auth.ts        # JWT cookie helpers, requireAuth, requireAdmin
│       ├── models/                   # Mongoose schemas (User, Postcard, ReplyRequest, Message, Report)
│       └── store.ts                  # Data access layer (MongoDB + in-memory fallback)
├── .env.example                      # Environment variable template
├── render.yaml                       # Render Blueprint for backend deployment
└── package.json                      # Root scripts for running frontend & backend together
```

## API Overview

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Health check endpoint |
| `POST` | `/api/auth/google` | Public | Verify Google ID token (`@ssru.ac.th`) and issue JWT session cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Member | Get current authenticated user |
| `PUT` | `/api/profile` | Member | Create or update user postcard profile |
| `POST` | `/api/uploads` | Member | Upload up to 5 images (Cloudinary or local fallback) |
| `GET` | `/api/postcards/random` | Member | Fetch randomized postcards for discovery |
| `GET` | `/api/postcards/search` | Member | Search & filter postcards with pagination |
| `POST` | `/api/replies` | Member | Send an initial reply request to a postcard |
| `GET` | `/api/inbox` | Member | Fetch incoming requests and active conversations |
| `POST` | `/api/replies/:requestId/respond` | Member | Accept or decline a reply request |
| `GET` | `/api/conversations/:conversationId` | Member | Fetch messages in an accepted conversation |
| `POST` | `/api/conversations/:conversationId/messages` | Member | Send a message in an accepted conversation |
| `POST` | `/api/reports` | Member | Report a postcard |
| `GET` | `/api/admin/reports` | Admin | View moderation reports (`OWNER_EMAIL` only) |

## Getting Started

### Prerequisites

- Node.js `>= 22.13.0`
- Google Cloud OAuth 2.0 Web Client ID
- *(Optional for local dev)* MongoDB Atlas connection string & Cloudinary account

### Local Development

1. **Clone the repository and install dependencies**
   ```bash
   npm run install:all
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Update `.env.local` with your values (see [Environment Variables](#environment-variables)).

3. **Run both frontend and backend concurrently**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:3000`
   - Backend API: `http://localhost:4000`

### Environment Variables

| Variable | Side | Description |
| --- | --- | --- |
| `BACKEND_URL` | Frontend | Backend API base URL used by Next.js `/api/*` rewrites (default: `http://localhost:4000`) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Frontend | Google OAuth 2.0 Web Client ID |
| `PORT` | Backend | Express server port (default: `4000`) |
| `WEB_ORIGIN` | Backend | Allowed frontend origin for CORS (e.g. `http://localhost:3000`) |
| `MONGODB_URI` | Backend | MongoDB connection string (falls back to in-memory store if omitted) |
| `JWT_SECRET` | Backend | Strong random secret for signing JWT session cookies |
| `GOOGLE_CLIENT_ID` | Backend | Google OAuth 2.0 Web Client ID (must match frontend) |
| `OWNER_EMAIL` | Backend | Single `@ssru.ac.th` admin account allowed to access `/admin` |
| `CLOUDINARY_CLOUD_NAME` | Backend | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Backend | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Backend | Cloudinary API secret |

## Scripts

```bash
npm run dev        # Start frontend & backend in parallel
npm run build      # Build both frontend and backend
npm run lint       # Run frontend ESLint and backend TypeScript typecheck
```

## Deployment

- **Frontend (Vercel)**: Connect this repository with Root Directory set to `frontend` (uses `frontend/vercel.json`). Set `BACKEND_URL` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
- **Backend (Render)**: Deploy using the included `render.yaml` Blueprint (`rootDir: backend`, `healthCheckPath: /health`). Configure `MONGODB_URI`, `GOOGLE_CLIENT_ID`, `OWNER_EMAIL`, `WEB_ORIGIN`, and Cloudinary credentials in Render, and add your Vercel URL to Google Cloud Authorized JavaScript Origins.
