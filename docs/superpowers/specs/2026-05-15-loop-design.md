# Loop — Design Spec
_Date: 2026-05-15_

## Overview

Loop is a TikTok-style game discovery platform. Users scroll a vertical snap feed of full-screen, playable HTML5 games embedded via iframe. They can like/dislike games, and the platform records dwell time for future recommendation training.

**MVP scope:** Login page, Feed (explore loop), Profile page. No video content, no recommendation engine yet.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Frontend | React (Vite), Swiper.js, React Query (TanStack), axios |
| Backend | Node.js + Express |
| Database | MongoDB + Mongoose |
| Auth | Clerk (handles OAuth — Google, GitHub, etc.) |
| Containerization | Docker + docker-compose |

---

## Project Structure

```
loop/                              ← monorepo root
├── docker-compose.yml             ← prod-parity (built images)
├── docker-compose.dev.yml         ← dev (volume mounts, host Node)
├── package.json                   ← root scripts, concurrently
├── README.md
├── client/                        ← Vite + React
│   ├── src/
│   │   ├── components/            ← GamePanel, Navbar, LikeButton, GameCard
│   │   ├── pages/                 ← FeedPage, LoginPage, ProfilePage
│   │   ├── hooks/                 ← useDwellTracker, useGames, useInteractions
│   │   ├── lib/                   ← axios instance, queryClient
│   │   └── main.jsx
│   ├── Dockerfile                 ← prod: vite build → nginx
│   └── .env
└── server/                        ← Express + Mongoose
    ├── src/
    │   ├── models/                ← User, Game, Interaction
    │   ├── routes/                ← users, games, interactions, recommendations
    │   ├── services/              ← recommendationService.js (stub)
    │   ├── middleware/            ← clerkAuth.js, errorHandler.js
    │   └── index.js
    ├── seed.js
    ├── Dockerfile                 ← node:20-alpine
    └── .env
```

---

## Docker Setup

**Development (local):**
- `docker-compose.dev.yml` runs MongoDB only
- Client and server run on the host via `npm run dev` (concurrently from root)
- Vite HMR works at full speed with no container overhead

**Prod-parity:**
- `docker-compose.yml` runs all three services: `mongo`, `server`, `client`
- Client: Vite build output served by nginx
- Server: node:20-alpine image
- All services on a shared Docker network; server connects to `mongo:27017`

---

## Auth — Clerk

Clerk owns all credential management and OAuth (Google, GitHub, etc.). The Express backend verifies Clerk JWTs — no custom session logic.

**Flow:**
1. User lands on `/login` → Clerk's `<SignIn />` component handles OAuth
2. After sign-in, `useAuth().getToken()` from `@clerk/react` provides the session JWT
3. An axios request interceptor reads this token and injects `Authorization: Bearer <token>` on every request
4. Express `clerkAuth` middleware verifies the token using `@clerk/express`; attaches `req.auth.userId`
5. On first sign-in, client calls `POST /api/users/sync` to upsert a User doc in MongoDB (keyed on `clerkUserId`)

The `User` Mongoose model stores only: `clerkUserId` (string, unique), `created_at`. Clerk holds email, name, avatar.

---

## Backend API

### Models

**Game**
```
title           String, required
description     String
genre_tags      [String]
iframe_url      String, required
steam_url       String
thumbnail_url   String
developer_name  String
is_video        Boolean, default false
created_at      Date
```

**Interaction**
```
user_id         ObjectId → User
game_id         ObjectId → Game
type            enum: "like" | "dislike" | "impression"
dwell_time      Number (ms)
timestamp       Date
```

**User**
```
clerkUserId     String, unique, required
created_at      Date
```

### Routes

```
POST   /api/users/sync                  ← upsert User doc after Clerk sign-in (auth required)

GET    /api/games                       ← paginated list (?page, ?limit)
GET    /api/games/:id                   ← single game

POST   /api/interactions/like           ← { game_id } (auth required)
POST   /api/interactions/dislike        ← { game_id } (auth required)
POST   /api/interactions/impression     ← { game_id, dwell_time } (auth required)

GET    /api/recommendations             ← returns feed games (auth optional)
```

All responses: `{ success: boolean, data: any, error?: string }`

### Recommendation Service (stub)

`server/src/services/recommendationService.js` exports a single async function:

```js
// Returns an array of Game documents for the feed.
// Auth userId provided when available.
// Currently: random shuffle. Replace with real algo here.
async function getRecommendations(userId, limit) { ... }
```

The route calls this service — the API contract never changes when the real engine is added.

---

## Frontend

### Pages

**`/login`** — Clerk `<SignIn />` component, centered on a dark background. Redirects to `/` after auth.

**`/` (Feed)** — Full-viewport Swiper vertical feed. Fetches from `/api/recommendations` via `useInfiniteQuery`. Each slide is a `<GamePanel />`.

**`/profile`** — Three sections:
1. Header: Clerk avatar + display name + member since date
2. Liked Games: horizontal scroll shelf of game cards (fetched by querying Interactions where `type = "like"` for the current user, then populating the linked Game docs)
3. Account: Sign Out button only

### GamePanel Component

- Full-screen slide
- Game embedded via `<iframe sandbox="allow-scripts allow-same-origin" />`
- Only `activeIndex - 1`, `activeIndex`, and `activeIndex + 1` slides have a real `src` (others render an empty div to kill audio/CPU)
- **Ghost Idle UI:** all overlay elements render at `opacity: 0.15`, `pointer-events: none` by default
  - Tapping the right ~20% of the screen sets `uiVisible = true` → elements animate to `opacity: 1`, `pointer-events: auto`
  - Auto-hides after 3 seconds of no interaction
- **Bottom-left overlay (ghost):** game title, developer name, genre tag chips — electric blue accent
- **Right-side buttons (ghost):** like (👍), dislike (👎), Steam link (🔗 — only if `steam_url` exists)
- Like/dislike: `useMutation` with optimistic UI, button highlights with blue glow on press, rolls back on error
- **Dwell tracking:** timer starts when slide becomes active, stops on slide change; posts `impression` if dwell > 2s

### Design

- **Color:** near-black background (`#080c14`), electric blue accent (`#00d4ff`)
- **Texture:** subtle scanline overlay via `repeating-linear-gradient`
- **Typography:** system sans-serif, sharp weights — no pixel fonts
- **Navbar:** minimal top bar, app name left, profile icon right; `position: fixed`, nearly transparent

### State & Data

- **React Query** for all server state: feed (`useInfiniteQuery`), liked games, mutations
- **Axios instance** in `lib/axios.js` — injects Clerk JWT into every request header automatically
- No global state manager — component-local `useState` for UI state (uiVisible, dwell timer)

---

## Seed Data

`server/seed.js` inserts 8 real open-license HTML5 games from js13kgames.com into MongoDB. Each entry includes: title, description, genre_tags, iframe_url (direct embed link), developer_name, thumbnail_url. No video entries in seed data.

---

## Environment Variables

**`server/.env`**
```
MONGODB_URI=mongodb://mongo:27017/loop
PORT=5000
CLIENT_URL=http://localhost:5173
CLERK_SECRET_KEY=
```

**`client/.env`**
```
VITE_API_URL=http://localhost:5000
VITE_CLERK_PUBLISHABLE_KEY=
```

---

## Out of Scope (MVP)

- Recommendation engine (stub only)
- Video content (`is_video` field exists in schema but nothing seeded)
- Admin panel / game management UI
- Push notifications
- Social features (comments, sharing)
