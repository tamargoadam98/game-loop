# loop

A TikTok-style HTML5 game discovery platform. Scroll through a vertical feed of playable games, like what you enjoy, and build your taste profile.

## Tech Stack

- **Frontend:** React (Vite), Swiper.js, TanStack Query, @clerk/react
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB
- **Auth:** Clerk (Google, GitHub, and more via Clerk dashboard)
- **Docker:** Full prod-parity compose + dev compose (MongoDB only)

## Prerequisites

1. [Docker](https://www.docker.com/) installed and running
2. [Node.js 20+](https://nodejs.org/)
3. A [Clerk](https://clerk.com) account — create a new application, enable OAuth providers in the Clerk dashboard

## Local Development Setup

### 1. Clone and install dependencies

```bash
git clone <repo-url> loop
cd loop
npm run install:all
```

### 2. Configure environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Fill in `server/.env`:
- `CLERK_SECRET_KEY` — from Clerk dashboard → API Keys → Secret key

Fill in `client/.env`:
- `VITE_CLERK_PUBLISHABLE_KEY` — from Clerk dashboard → API Keys → Publishable key

### 3. Start MongoDB via Docker

```bash
docker compose -f docker-compose.dev.yml up -d
```

### 4. Seed the database

```bash
cd server && npm run seed && cd ..
```

### 5. Start both services

```bash
npm run dev
```

Client runs at `http://localhost:5173`. Server runs at `http://localhost:5000`.

## Running Tests

```bash
# Backend tests
cd server && npm test

# Frontend tests
cd client && npm test
```

## Prod-Parity Docker

Runs the full stack (MongoDB + Express API + nginx-served React build) in containers:

```bash
CLERK_SECRET_KEY=sk_live_... docker compose up --build
```

App available at `http://localhost`.

## Project Structure

```
loop/
├── client/          React frontend (Vite)
├── server/          Express backend
├── docker-compose.yml         Full stack (prod-parity)
├── docker-compose.dev.yml     MongoDB only (dev)
└── package.json               Root dev runner (concurrently)
```

## Adding Real Recommendations

The recommendation engine is stubbed in `server/src/services/recommendationService.js`. Replace the function body of `getRecommendations(userId, limit)` — the route and API contract don't need to change.
