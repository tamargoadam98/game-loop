# Loop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a MERN + Clerk monorepo for Loop — a TikTok-style HTML5 game discovery platform with a vertical scroll feed, like/dislike interactions, and user profiles.

**Architecture:** Monorepo with `/server` (Express + Mongoose) and `/client` (Vite + React). Clerk handles all auth and OAuth. Docker Compose provides a MongoDB container for dev and a full prod-parity stack via `docker-compose.yml`. The game feed uses Swiper.js for vertical snapping and TanStack Query (React Query) for infinite pagination with dwell-time impression tracking.

**Tech Stack:** Node.js, Express, Mongoose, @clerk/express, Vite, React 18, @clerk/react, Swiper v11, TanStack Query v5, axios, Jest, Supertest, mongodb-memory-server, Vitest, @testing-library/react, Docker

---

## File Map

```
loop/
├── .gitignore
├── package.json                              root dev script (concurrently)
├── README.md
├── docker-compose.yml                        prod: mongo + server + nginx client
├── docker-compose.dev.yml                    dev: mongo only
│
├── server/
│   ├── package.json
│   ├── jest.config.js
│   ├── .env.example
│   ├── Dockerfile
│   ├── seed.js
│   └── src/
│       ├── app.js                            Express app config, exported for tests
│       ├── index.js                          DB connect + server start
│       ├── models/
│       │   ├── User.js
│       │   ├── Game.js
│       │   └── Interaction.js
│       ├── middleware/
│       │   ├── clerkAuth.js                  exports requireAuth() from @clerk/express
│       │   └── errorHandler.js
│       ├── routes/
│       │   ├── users.js                      POST /api/users/sync
│       │   ├── games.js                      GET /api/games, GET /api/games/:id
│       │   ├── interactions.js               POST like/dislike/impression
│       │   └── recommendations.js            GET /api/recommendations
│       ├── services/
│       │   └── recommendationService.js      stub: $sample random shuffle
│       └── __tests__/
│           ├── testSetup.js                  mongodb-memory-server helpers
│           ├── routes/
│           │   ├── games.test.js
│           │   ├── users.test.js
│           │   ├── interactions.test.js
│           │   └── recommendations.test.js
│
└── client/
    ├── package.json
    ├── vite.config.js                        also configures Vitest
    ├── index.html
    ├── .env.example
    ├── Dockerfile                            prod: vite build → nginx
    └── src/
        ├── main.jsx                          ClerkProvider + QueryClientProvider + App
        ├── App.jsx                           BrowserRouter + routes
        ├── index.css                         CSS vars, body, scanline
        ├── lib/
        │   ├── axios.js                      axios instance (baseURL from env)
        │   └── queryClient.js               TanStack Query client
        ├── components/
        │   ├── ClerkAxiosSetup.jsx           injects Clerk JWT into axios on mount
        │   ├── Navbar.jsx
        │   ├── GamePanel.jsx                 full-screen iframe slide
        │   ├── GameCard.jsx                  small card for profile shelf
        │   └── ProtectedRoute.jsx            redirects to /login if not signed in
        ├── hooks/
        │   ├── useDwellTracker.js            tracks time-on-slide, calls onImpression
        │   ├── useGames.js                   useInfiniteQuery → /api/recommendations
        │   └── useInteractions.js            like/dislike/impression mutations
        ├── pages/
        │   ├── LoginPage.jsx                 Clerk <SignIn /> centered
        │   ├── FeedPage.jsx                  Swiper vertical feed
        │   └── ProfilePage.jsx               avatar + liked shelf + sign out
        └── __tests__/
            ├── setup.js                      @testing-library/jest-dom import
            └── hooks/
                └── useDwellTracker.test.jsx
```

---

## Task 1: Monorepo Root Scaffold

**Files:**
- Create: `.gitignore`
- Create: `package.json`

- [ ] **Step 1: Create `.gitignore`**

```
node_modules/
.env
.env.local
dist/
.superpowers/
*.log
```

- [ ] **Step 2: Create root `package.json`**

```json
{
  "name": "loop",
  "private": true,
  "scripts": {
    "dev": "concurrently \"npm run dev --prefix server\" \"npm run dev --prefix client\"",
    "install:all": "npm install && npm install --prefix server && npm install --prefix client"
  },
  "devDependencies": {
    "concurrently": "^8.2.2"
  }
}
```

- [ ] **Step 3: Install root deps**

```bash
npm install
```

Expected: `node_modules/` created, `concurrently` installed.

- [ ] **Step 4: Commit**

```bash
git add .gitignore package.json package-lock.json
git commit -m "chore: monorepo root scaffold"
```

---

## Task 2: Server Foundation

**Files:**
- Create: `server/package.json`
- Create: `server/jest.config.js`
- Create: `server/.env.example`
- Create: `server/src/app.js`
- Create: `server/src/index.js`

- [ ] **Step 1: Create `server/package.json`**

```json
{
  "name": "loop-server",
  "private": true,
  "scripts": {
    "dev": "nodemon src/index.js",
    "start": "node src/index.js",
    "test": "jest --runInBand --forceExit"
  },
  "dependencies": {
    "@clerk/express": "^1.3.0",
    "cookie-parser": "^1.4.6",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "mongoose": "^8.4.1"
  },
  "devDependencies": {
    "jest": "^29.7.0",
    "mongodb-memory-server": "^9.3.0",
    "nodemon": "^3.1.4",
    "supertest": "^7.0.0"
  }
}
```

- [ ] **Step 2: Create `server/jest.config.js`**

```js
module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.js'],
};
```

- [ ] **Step 3: Create `server/.env.example`**

```
MONGODB_URI=mongodb://localhost:27017/loop
PORT=5000
CLIENT_URL=http://localhost:5173
CLERK_SECRET_KEY=sk_test_your_key_here
```

Copy to `server/.env` and fill in real values. `CLERK_SECRET_KEY` comes from your Clerk dashboard → API Keys.

- [ ] **Step 4: Create `server/src/app.js`**

```js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { clerkMiddleware } = require('@clerk/express');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(clerkMiddleware());

app.use('/api/users', require('./routes/users'));
app.use('/api/games', require('./routes/games'));
app.use('/api/interactions', require('./routes/interactions'));
app.use('/api/recommendations', require('./routes/recommendations'));

app.use(require('./middleware/errorHandler'));

module.exports = app;
```

- [ ] **Step 5: Create `server/src/index.js`**

```js
const mongoose = require('mongoose');
const app = require('./app');

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on :${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err);
    process.exit(1);
  });
```

- [ ] **Step 6: Install server deps**

```bash
cd server && npm install && cd ..
```

- [ ] **Step 7: Commit**

```bash
git add server/
git commit -m "chore: server foundation — Express app + Jest config"
```

---

## Task 3: Mongoose Models

**Files:**
- Create: `server/src/models/User.js`
- Create: `server/src/models/Game.js`
- Create: `server/src/models/Interaction.js`

- [ ] **Step 1: Create `server/src/models/User.js`**

```js
const { Schema, model } = require('mongoose');

const userSchema = new Schema({
  clerkUserId: { type: String, unique: true, required: true },
  created_at: { type: Date, default: Date.now },
});

module.exports = model('User', userSchema);
```

- [ ] **Step 2: Create `server/src/models/Game.js`**

```js
const { Schema, model } = require('mongoose');

const gameSchema = new Schema({
  title: { type: String, required: true },
  description: String,
  genre_tags: [String],
  iframe_url: { type: String, required: true },
  steam_url: String,
  thumbnail_url: String,
  developer_name: String,
  is_video: { type: Boolean, default: false },
  created_at: { type: Date, default: Date.now },
});

module.exports = model('Game', gameSchema);
```

- [ ] **Step 3: Create `server/src/models/Interaction.js`**

```js
const { Schema, model, Types } = require('mongoose');

const interactionSchema = new Schema({
  user_id: { type: Types.ObjectId, ref: 'User', required: true },
  game_id: { type: Types.ObjectId, ref: 'Game', required: true },
  type: { type: String, enum: ['like', 'dislike', 'impression'], required: true },
  dwell_time: Number,
  timestamp: { type: Date, default: Date.now },
});

module.exports = model('Interaction', interactionSchema);
```

- [ ] **Step 4: Commit**

```bash
git add server/src/models/
git commit -m "feat: Mongoose models — User, Game, Interaction"
```

---

## Task 4: Error Handler + Test Setup Helpers

**Files:**
- Create: `server/src/middleware/errorHandler.js`
- Create: `server/src/middleware/clerkAuth.js`
- Create: `server/src/__tests__/testSetup.js`

- [ ] **Step 1: Create `server/src/middleware/errorHandler.js`**

```js
module.exports = (err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal server error';
  res.status(status).json({ success: false, error: message });
};
```

- [ ] **Step 2: Create `server/src/middleware/clerkAuth.js`**

```js
const { requireAuth } = require('@clerk/express');

// Apply to any route that requires a signed-in user.
// Attaches req.auth.userId on success; returns 401 otherwise.
module.exports = requireAuth();
```

- [ ] **Step 3: Create `server/src/routes/users.js` placeholder** (needed so `app.js` doesn't crash on require)

```js
const router = require('express').Router();
module.exports = router;
```

Repeat for `server/src/routes/games.js`, `server/src/routes/interactions.js`, `server/src/routes/recommendations.js` — all identical placeholders for now.

- [ ] **Step 4: Write the failing test — verify test setup works**

Create `server/src/__tests__/testSetup.js`:

```js
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let mongod;

const connect = async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
};

const disconnect = async () => {
  await mongoose.disconnect();
  await mongod.stop();
};

const clearDB = async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
};

module.exports = { connect, disconnect, clearDB };
```

Create `server/src/__tests__/routes/games.test.js` with a smoke test:

```js
jest.mock('@clerk/express', () => ({
  clerkMiddleware: () => (req, res, next) => next(),
  requireAuth: () => (req, res, next) => {
    req.auth = { userId: 'test-clerk-user-id' };
    next();
  },
  getAuth: (req) => req.auth || { userId: null },
}));

const request = require('supertest');
const app = require('../../app');
const { connect, disconnect, clearDB } = require('../testSetup');

beforeAll(connect);
afterEach(clearDB);
afterAll(disconnect);

describe('GET /api/games', () => {
  it('returns empty list when no games exist', async () => {
    const res = await request(app).get('/api/games');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: [] });
  });
});
```

- [ ] **Step 5: Run test — expect FAIL (route not implemented yet)**

```bash
cd server && npm test -- --testPathPattern=games.test.js
```

Expected: test fails with something like `expected { success: false, error: ... }` or a 404 — because the games route is a placeholder.

- [ ] **Step 6: Commit test setup and middleware**

```bash
git add server/src/middleware/ server/src/__tests__/ server/src/routes/
git commit -m "test: add test setup helpers and smoke test scaffold"
```

---

## Task 5: Games Routes

**Files:**
- Modify: `server/src/routes/games.js`
- Modify: `server/src/__tests__/routes/games.test.js`

- [ ] **Step 1: Fill out `server/src/__tests__/routes/games.test.js`**

```js
jest.mock('@clerk/express', () => ({
  clerkMiddleware: () => (req, res, next) => next(),
  requireAuth: () => (req, res, next) => {
    req.auth = { userId: 'test-clerk-user-id' };
    next();
  },
  getAuth: (req) => req.auth || { userId: null },
}));

const request = require('supertest');
const app = require('../../app');
const Game = require('../../models/Game');
const { connect, disconnect, clearDB } = require('../testSetup');

beforeAll(connect);
afterEach(clearDB);
afterAll(disconnect);

describe('GET /api/games', () => {
  it('returns empty list when no games exist', async () => {
    const res = await request(app).get('/api/games');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: [] });
  });

  it('returns paginated games', async () => {
    await Game.create([
      { title: 'Game 1', iframe_url: 'https://example.com/1' },
      { title: 'Game 2', iframe_url: 'https://example.com/2' },
      { title: 'Game 3', iframe_url: 'https://example.com/3' },
    ]);
    const res = await request(app).get('/api/games?page=1&limit=2');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });

  it('returns second page correctly', async () => {
    await Game.create([
      { title: 'Game 1', iframe_url: 'https://example.com/1' },
      { title: 'Game 2', iframe_url: 'https://example.com/2' },
      { title: 'Game 3', iframe_url: 'https://example.com/3' },
    ]);
    const res = await request(app).get('/api/games?page=2&limit=2');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });
});

describe('GET /api/games/:id', () => {
  it('returns 404 for nonexistent id', async () => {
    const res = await request(app).get('/api/games/000000000000000000000000');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('returns game by id', async () => {
    const game = await Game.create({ title: 'Test Game', iframe_url: 'https://example.com' });
    const res = await request(app).get(`/api/games/${game._id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Test Game');
  });
});
```

- [ ] **Step 2: Run tests — verify they all fail**

```bash
cd server && npm test -- --testPathPattern=games.test.js
```

Expected: all tests fail (route returns nothing useful yet).

- [ ] **Step 3: Implement `server/src/routes/games.js`**

```js
const router = require('express').Router();
const Game = require('../models/Game');

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;
    const data = await Game.find().skip(skip).limit(limit).lean();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const game = await Game.findById(req.params.id).lean();
    if (!game) {
      const err = new Error('Game not found');
      err.status = 404;
      return next(err);
    }
    res.json({ success: true, data: game });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
cd server && npm test -- --testPathPattern=games.test.js
```

Expected: all 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add server/src/routes/games.js server/src/__tests__/routes/games.test.js
git commit -m "feat: GET /api/games and GET /api/games/:id with tests"
```

---

## Task 6: Users Sync Route

**Files:**
- Modify: `server/src/routes/users.js`
- Create: `server/src/__tests__/routes/users.test.js`

- [ ] **Step 1: Write failing test**

Create `server/src/__tests__/routes/users.test.js`:

```js
jest.mock('@clerk/express', () => ({
  clerkMiddleware: () => (req, res, next) => next(),
  requireAuth: () => (req, res, next) => {
    req.auth = { userId: 'test-clerk-user-id' };
    next();
  },
  getAuth: (req) => req.auth || { userId: null },
}));

const request = require('supertest');
const app = require('../../app');
const User = require('../../models/User');
const { connect, disconnect, clearDB } = require('../testSetup');

beforeAll(connect);
afterEach(clearDB);
afterAll(disconnect);

describe('POST /api/users/sync', () => {
  it('creates a new user doc on first sync', async () => {
    const res = await request(app)
      .post('/api/users/sync')
      .set('Authorization', 'Bearer fake-token');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const user = await User.findOne({ clerkUserId: 'test-clerk-user-id' });
    expect(user).toBeTruthy();
  });

  it('returns the same user on second sync (upsert)', async () => {
    await request(app).post('/api/users/sync').set('Authorization', 'Bearer fake-token');
    await request(app).post('/api/users/sync').set('Authorization', 'Bearer fake-token');

    const count = await User.countDocuments({ clerkUserId: 'test-clerk-user-id' });
    expect(count).toBe(1);
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
cd server && npm test -- --testPathPattern=users.test.js
```

- [ ] **Step 3: Implement `server/src/routes/users.js`**

```js
const router = require('express').Router();
const User = require('../models/User');
const clerkAuth = require('../middleware/clerkAuth');

router.post('/sync', clerkAuth, async (req, res, next) => {
  try {
    const { userId } = req.auth;
    const user = await User.findOneAndUpdate(
      { clerkUserId: userId },
      { clerkUserId: userId },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
cd server && npm test -- --testPathPattern=users.test.js
```

Expected: 2 tests pass.

- [ ] **Step 5: Commit**

```bash
git add server/src/routes/users.js server/src/__tests__/routes/users.test.js
git commit -m "feat: POST /api/users/sync with upsert and tests"
```

---

## Task 7: Interactions Routes

**Files:**
- Modify: `server/src/routes/interactions.js`
- Create: `server/src/__tests__/routes/interactions.test.js`

- [ ] **Step 1: Write failing tests**

Create `server/src/__tests__/routes/interactions.test.js`:

```js
jest.mock('@clerk/express', () => ({
  clerkMiddleware: () => (req, res, next) => next(),
  requireAuth: () => (req, res, next) => {
    req.auth = { userId: 'test-clerk-user-id' };
    next();
  },
  getAuth: (req) => req.auth || { userId: null },
}));

const request = require('supertest');
const app = require('../../app');
const Game = require('../../models/Game');
const User = require('../../models/User');
const Interaction = require('../../models/Interaction');
const { connect, disconnect, clearDB } = require('../testSetup');

beforeAll(connect);
afterEach(clearDB);
afterAll(disconnect);

let game, user;

beforeEach(async () => {
  game = await Game.create({ title: 'Test Game', iframe_url: 'https://example.com' });
  user = await User.create({ clerkUserId: 'test-clerk-user-id' });
});

describe('POST /api/interactions/like', () => {
  it('creates a like interaction', async () => {
    const res = await request(app)
      .post('/api/interactions/like')
      .set('Authorization', 'Bearer fake-token')
      .send({ game_id: game._id });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const interaction = await Interaction.findOne({ type: 'like' });
    expect(interaction).toBeTruthy();
    expect(interaction.game_id.toString()).toBe(game._id.toString());
    expect(interaction.user_id.toString()).toBe(user._id.toString());
  });
});

describe('POST /api/interactions/dislike', () => {
  it('creates a dislike interaction', async () => {
    const res = await request(app)
      .post('/api/interactions/dislike')
      .set('Authorization', 'Bearer fake-token')
      .send({ game_id: game._id });

    expect(res.status).toBe(201);
    const interaction = await Interaction.findOne({ type: 'dislike' });
    expect(interaction).toBeTruthy();
  });
});

describe('POST /api/interactions/impression', () => {
  it('creates an impression with dwell_time', async () => {
    const res = await request(app)
      .post('/api/interactions/impression')
      .set('Authorization', 'Bearer fake-token')
      .send({ game_id: game._id, dwell_time: 5000 });

    expect(res.status).toBe(201);
    const interaction = await Interaction.findOne({ type: 'impression' });
    expect(interaction.dwell_time).toBe(5000);
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
cd server && npm test -- --testPathPattern=interactions.test.js
```

- [ ] **Step 3: Implement `server/src/routes/interactions.js`**

```js
const router = require('express').Router();
const Interaction = require('../models/Interaction');
const User = require('../models/User');
const clerkAuth = require('../middleware/clerkAuth');

async function getUserId(clerkUserId) {
  const user = await User.findOne({ clerkUserId });
  if (!user) throw Object.assign(new Error('User not synced'), { status: 400 });
  return user._id;
}

router.post('/like', clerkAuth, async (req, res, next) => {
  try {
    const user_id = await getUserId(req.auth.userId);
    const interaction = await Interaction.create({
      user_id,
      game_id: req.body.game_id,
      type: 'like',
    });
    res.status(201).json({ success: true, data: interaction });
  } catch (err) {
    next(err);
  }
});

router.post('/dislike', clerkAuth, async (req, res, next) => {
  try {
    const user_id = await getUserId(req.auth.userId);
    const interaction = await Interaction.create({
      user_id,
      game_id: req.body.game_id,
      type: 'dislike',
    });
    res.status(201).json({ success: true, data: interaction });
  } catch (err) {
    next(err);
  }
});

router.post('/impression', clerkAuth, async (req, res, next) => {
  try {
    const user_id = await getUserId(req.auth.userId);
    const interaction = await Interaction.create({
      user_id,
      game_id: req.body.game_id,
      type: 'impression',
      dwell_time: req.body.dwell_time,
    });
    res.status(201).json({ success: true, data: interaction });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
cd server && npm test -- --testPathPattern=interactions.test.js
```

Expected: 3 tests pass.

- [ ] **Step 5: Commit**

```bash
git add server/src/routes/interactions.js server/src/__tests__/routes/interactions.test.js
git commit -m "feat: interaction routes (like/dislike/impression) with tests"
```

---

## Task 8: Recommendations Route + Stub Service

**Files:**
- Create: `server/src/services/recommendationService.js`
- Modify: `server/src/routes/recommendations.js`
- Create: `server/src/__tests__/routes/recommendations.test.js`

- [ ] **Step 1: Write failing test**

Create `server/src/__tests__/routes/recommendations.test.js`:

```js
jest.mock('@clerk/express', () => ({
  clerkMiddleware: () => (req, res, next) => next(),
  requireAuth: () => (req, res, next) => {
    req.auth = { userId: 'test-clerk-user-id' };
    next();
  },
  getAuth: (req) => req.auth || { userId: null },
}));

const request = require('supertest');
const app = require('../../app');
const Game = require('../../models/Game');
const { connect, disconnect, clearDB } = require('../testSetup');

beforeAll(connect);
afterEach(clearDB);
afterAll(disconnect);

describe('GET /api/recommendations', () => {
  it('returns empty array when no games exist', async () => {
    const res = await request(app).get('/api/recommendations');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: [] });
  });

  it('returns up to limit games', async () => {
    await Game.create([
      { title: 'G1', iframe_url: 'https://example.com/1' },
      { title: 'G2', iframe_url: 'https://example.com/2' },
      { title: 'G3', iframe_url: 'https://example.com/3' },
    ]);
    const res = await request(app).get('/api/recommendations?limit=2');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(2);
  });

  it('works without auth header (unauthenticated users get random games)', async () => {
    await Game.create({ title: 'G1', iframe_url: 'https://example.com/1' });
    const res = await request(app).get('/api/recommendations');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
cd server && npm test -- --testPathPattern=recommendations.test.js
```

- [ ] **Step 3: Create `server/src/services/recommendationService.js`**

```js
const Game = require('../models/Game');

/**
 * Returns games for the feed.
 * STUB: returns a random sample. Replace this function body to add real recommendations.
 * The route and its API contract do not need to change.
 *
 * @param {string|null} userId  Clerk user ID (null for unauthenticated)
 * @param {number} limit        Number of games to return
 */
async function getRecommendations(userId, limit = 10) {
  const count = await Game.countDocuments();
  if (count === 0) return [];
  const sampleSize = Math.min(limit, count);
  return Game.aggregate([{ $sample: { size: sampleSize } }]);
}

module.exports = { getRecommendations };
```

- [ ] **Step 4: Implement `server/src/routes/recommendations.js`**

```js
const router = require('express').Router();
const { getAuth } = require('@clerk/express');
const { getRecommendations } = require('../services/recommendationService');

router.get('/', async (req, res, next) => {
  try {
    const { userId } = getAuth(req);
    const limit = Math.min(50, parseInt(req.query.limit) || 10);
    const data = await getRecommendations(userId, limit);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
```

- [ ] **Step 5: Run tests — verify they pass**

```bash
cd server && npm test -- --testPathPattern=recommendations.test.js
```

Expected: 3 tests pass.

- [ ] **Step 6: Run full test suite**

```bash
cd server && npm test
```

Expected: all tests across all files pass.

- [ ] **Step 7: Commit**

```bash
git add server/src/services/ server/src/routes/recommendations.js server/src/__tests__/routes/recommendations.test.js
git commit -m "feat: recommendations route with random-shuffle stub service"
```

---

## Task 9: Seed Data

**Files:**
- Create: `server/seed.js`

- [ ] **Step 1: Create `server/seed.js`**

```js
require('dotenv').config();
const mongoose = require('mongoose');
const Game = require('./src/models/Game');

const games = [
  {
    title: 'HexGL',
    description: 'A futuristic high-speed racing game built on HTML5, inspired by F-Zero and Wipeout.',
    genre_tags: ['racing', 'action', 'futuristic'],
    iframe_url: 'https://hexgl.bkcore.com/',
    developer_name: 'Thibaut Despoulain',
    thumbnail_url: '',
  },
  {
    title: '2048',
    description: 'Join the numbers and get to the 2048 tile. Simple rules, endless depth.',
    genre_tags: ['puzzle', 'strategy', 'casual'],
    iframe_url: 'https://gabrielecirulli.github.io/2048/',
    developer_name: 'Gabriele Cirulli',
    thumbnail_url: '',
  },
  {
    title: 'Hextris',
    description: 'A fast-paced puzzle game inspired by Tetris, played on a hexagonal grid.',
    genre_tags: ['puzzle', 'arcade', 'casual'],
    iframe_url: 'https://hextris.io/',
    developer_name: 'Logan Engstrom',
    thumbnail_url: '',
  },
  {
    title: 'Underrun',
    description: 'A twin-stick shooter that fits in 13KB — built for js13kGames.',
    genre_tags: ['shooter', 'action', 'arcade'],
    iframe_url: 'https://phoboslab.org/underrun/',
    developer_name: 'Dominic Szablewski',
    thumbnail_url: '',
  },
  {
    title: 'JavaScript Asteroids',
    description: 'A faithful HTML5 canvas remake of the classic Asteroids arcade game.',
    genre_tags: ['arcade', 'shooter', 'retro'],
    iframe_url: 'https://jakesgordon.github.io/javascript-asteroids/',
    developer_name: 'Jake Gordon',
    thumbnail_url: '',
  },
  {
    title: 'Pac-Man',
    description: 'A Pac-Man recreation built with vanilla JavaScript and HTML5 canvas.',
    genre_tags: ['arcade', 'retro', 'casual'],
    iframe_url: 'https://pacman.platzh1rsch.ch/',
    developer_name: 'platzh1rsch',
    thumbnail_url: '',
  },
  {
    title: 'Snakisms',
    description: 'Snake with philosophical twists. Each level plays by different rules.',
    genre_tags: ['puzzle', 'arcade', 'experimental'],
    iframe_url: 'https://pippinbarr.com/snakisms/',
    developer_name: 'Pippin Barr',
    thumbnail_url: '',
  },
  {
    title: 'Good Boy',
    description: 'A tiny narrative game about a dog. Made in 13KB for js13kGames.',
    genre_tags: ['narrative', 'casual', 'minimalist'],
    iframe_url: 'https://js13kgames.com/entries/2022/good-boy/',
    developer_name: 'js13kGames Community',
    thumbnail_url: '',
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Game.deleteMany({});
  const inserted = await Game.insertMany(games);
  console.log(`Seeded ${inserted.length} games.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
```

> **Note:** Some of these iframe URLs may be blocked by `X-Frame-Options` headers on the host site. Test each URL by loading it in an `<iframe>` locally. Replace any that block with alternatives from https://js13kgames.com/entries or https://itch.io (with embeds enabled).

- [ ] **Step 2: Add seed script to `server/package.json`**

Add under `"scripts"`:
```json
"seed": "node seed.js"
```

- [ ] **Step 3: Commit**

```bash
git add server/seed.js server/package.json
git commit -m "feat: seed script with 8 HTML5 games"
```

---

## Task 10: Docker Files

**Files:**
- Create: `server/Dockerfile`
- Create: `client/Dockerfile`
- Create: `docker-compose.yml`
- Create: `docker-compose.dev.yml`
- Create: `client/nginx.conf`

- [ ] **Step 1: Create `server/Dockerfile`**

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src/ ./src/
EXPOSE 5000
CMD ["node", "src/index.js"]
```

- [ ] **Step 2: Create `client/nginx.conf`**

> **Prod note:** In production, the client is served by nginx, which proxies `/api/` to the server container. The `VITE_API_URL` must be empty in the prod build so axios uses relative URLs that nginx handles. Set `VITE_API_URL=http://localhost:5000` only in `client/.env` for local dev.

```nginx
server {
  listen 80;
  root /usr/share/nginx/html;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }

  location /api/ {
    proxy_pass http://server:5000;
    proxy_set_header Host $host;
  }
}
```

- [ ] **Step 3: Create `client/Dockerfile`**

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# VITE_* vars are baked in at build time, not runtime
ARG VITE_CLERK_PUBLISHABLE_KEY
ARG VITE_API_URL=""
ENV VITE_CLERK_PUBLISHABLE_KEY=$VITE_CLERK_PUBLISHABLE_KEY
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

- [ ] **Step 4: Create `docker-compose.yml`** (prod-parity)

```yaml
services:
  mongo:
    image: mongo:7
    volumes:
      - mongo_data:/data/db
    networks:
      - loop

  server:
    build: ./server
    environment:
      MONGODB_URI: mongodb://mongo:27017/loop
      PORT: 5000
      CLIENT_URL: http://localhost
      CLERK_SECRET_KEY: ${CLERK_SECRET_KEY}
    depends_on:
      - mongo
    networks:
      - loop

  client:
    build:
      context: ./client
      args:
        VITE_CLERK_PUBLISHABLE_KEY: ${VITE_CLERK_PUBLISHABLE_KEY}
        # VITE_API_URL intentionally empty: nginx proxies /api/ to server
    ports:
      - "80:80"
    depends_on:
      - server
    networks:
      - loop

volumes:
  mongo_data:

networks:
  loop:
```

- [ ] **Step 5: Create `docker-compose.dev.yml`** (dev: mongo only)

```yaml
services:
  mongo:
    image: mongo:7
    ports:
      - "27017:27017"
    volumes:
      - mongo_data_dev:/data/db

volumes:
  mongo_data_dev:
```

Usage:
```bash
# Start dev MongoDB
docker compose -f docker-compose.dev.yml up -d

# Then in separate terminals:
cd server && npm run dev
cd client && npm run dev
```

- [ ] **Step 6: Commit**

```bash
git add server/Dockerfile client/Dockerfile client/nginx.conf docker-compose.yml docker-compose.dev.yml
git commit -m "chore: Docker files for server, client, and compose configs"
```

---

## Task 11: Client Foundation

**Files:**
- Create: `client/package.json`
- Create: `client/vite.config.js`
- Create: `client/index.html`
- Create: `client/.env.example`

- [ ] **Step 1: Create `client/package.json`**

```json
{
  "name": "loop-client",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest"
  },
  "dependencies": {
    "@clerk/react": "^5.2.0",
    "@tanstack/react-query": "^5.45.1",
    "axios": "^1.7.2",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.24.0",
    "swiper": "^11.1.4"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.4.6",
    "@testing-library/react": "^16.0.0",
    "@vitejs/plugin-react": "^4.3.1",
    "jsdom": "^24.1.0",
    "vitest": "^1.6.0"
  }
}
```

- [ ] **Step 2: Create `client/vite.config.js`**

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/__tests__/setup.js'],
    globals: true,
  },
});
```

- [ ] **Step 3: Create `client/index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>loop</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 4: Create `client/.env.example`**

```
VITE_API_URL=http://localhost:5000
VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
```

Copy to `client/.env` and fill in values from your Clerk dashboard.

- [ ] **Step 5: Install client deps**

```bash
cd client && npm install && cd ..
```

- [ ] **Step 6: Commit**

```bash
git add client/
git commit -m "chore: client foundation — Vite + React + Vitest config"
```

---

## Task 12: Client Lib + Global Styles

**Files:**
- Create: `client/src/lib/axios.js`
- Create: `client/src/lib/queryClient.js`
- Create: `client/src/index.css`
- Create: `client/src/__tests__/setup.js`

- [ ] **Step 1: Create `client/src/lib/axios.js`**

```js
import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});
```

- [ ] **Step 2: Create `client/src/lib/queryClient.js`**

```js
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,
      retry: 1,
    },
  },
});
```

- [ ] **Step 3: Create `client/src/index.css`**

```css
:root {
  --bg: #080c14;
  --bg-surface: rgba(5, 10, 20, 0.75);
  --accent: #00d4ff;
  --accent-dim: rgba(0, 212, 255, 0.2);
  --text: #ffffff;
  --text-muted: rgba(255, 255, 255, 0.55);
  --scanline: repeating-linear-gradient(
    0deg,
    transparent,
    transparent 2px,
    rgba(0, 0, 0, 0.12) 2px,
    rgba(0, 0, 0, 0.12) 4px
  );
}

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body, #root {
  height: 100%;
  overflow: hidden;
}

body {
  background: var(--bg);
  color: var(--text);
  font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
  -webkit-font-smoothing: antialiased;
}

button {
  cursor: pointer;
  background: none;
  border: none;
  font: inherit;
}
```

- [ ] **Step 4: Create `client/src/__tests__/setup.js`**

```js
import '@testing-library/jest-dom';
```

- [ ] **Step 5: Commit**

```bash
git add client/src/lib/ client/src/index.css client/src/__tests__/setup.js
git commit -m "feat: client axios instance, query client, global CSS vars"
```

---

## Task 13: App Entry + Router

**Files:**
- Create: `client/src/main.jsx`
- Create: `client/src/components/ClerkAxiosSetup.jsx`
- Create: `client/src/components/ProtectedRoute.jsx`
- Create: `client/src/App.jsx`

- [ ] **Step 1: Create `client/src/components/ClerkAxiosSetup.jsx`**

```jsx
import { useEffect } from 'react';
import { useAuth } from '@clerk/react';
import { api } from '../lib/axios';

export function ClerkAxiosSetup() {
  const { getToken } = useAuth();

  useEffect(() => {
    const id = api.interceptors.request.use(async (config) => {
      const token = await getToken();
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    });
    return () => api.interceptors.request.eject(id);
  }, [getToken]);

  return null;
}
```

- [ ] **Step 2: Create `client/src/components/ProtectedRoute.jsx`**

```jsx
import { useAuth } from '@clerk/react';
import { Navigate, Outlet } from 'react-router-dom';

export function ProtectedRoute() {
  const { isSignedIn, isLoaded } = useAuth();
  if (!isLoaded) return null;
  return isSignedIn ? <Outlet /> : <Navigate to="/login" replace />;
}
```

- [ ] **Step 3: Create `client/src/App.jsx`**

```jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ClerkAxiosSetup } from './components/ClerkAxiosSetup';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Navbar } from './components/Navbar';
import { LoginPage } from './pages/LoginPage';
import { FeedPage } from './pages/FeedPage';
import { ProfilePage } from './pages/ProfilePage';

export function App() {
  return (
    <BrowserRouter>
      <ClerkAxiosSetup />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<><Navbar /><Outlet /></>}>
            <Route path="/" element={<FeedPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
```

Note: The `<Outlet />` inside the nested route layout requires importing `Outlet` from `react-router-dom` — it's already imported in App.jsx above.

- [ ] **Step 4: Create `client/src/main.jsx`**

```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { ClerkProvider } from '@clerk/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { App } from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ClerkProvider publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </ClerkProvider>
  </React.StrictMode>
);
```

- [ ] **Step 5: Create placeholder page files so the app compiles**

Create `client/src/pages/LoginPage.jsx`:
```jsx
export function LoginPage() { return <div>Login</div>; }
```

Create `client/src/pages/FeedPage.jsx`:
```jsx
export function FeedPage() { return <div>Feed</div>; }
```

Create `client/src/pages/ProfilePage.jsx`:
```jsx
export function ProfilePage() { return <div>Profile</div>; }
```

Create `client/src/components/Navbar.jsx`:
```jsx
export function Navbar() { return <nav>loop</nav>; }
```

- [ ] **Step 6: Verify the dev server starts without errors**

First, start dev MongoDB:
```bash
docker compose -f docker-compose.dev.yml up -d
```

Then start the client:
```bash
cd client && npm run dev
```

Expected: Vite starts on `http://localhost:5173`. Opening it should show Clerk's sign-in redirect or a white page (no crash).

- [ ] **Step 7: Commit**

```bash
git add client/src/
git commit -m "feat: React app entry, router, Clerk + axios wiring"
```

---

## Task 14: useDwellTracker Hook

**Files:**
- Create: `client/src/hooks/useDwellTracker.js`
- Create: `client/src/__tests__/hooks/useDwellTracker.test.jsx`

- [ ] **Step 1: Write failing tests**

Create `client/src/__tests__/hooks/useDwellTracker.test.jsx`:

```jsx
import { renderHook, act } from '@testing-library/react';
import { useDwellTracker } from '../../hooks/useDwellTracker';

describe('useDwellTracker', () => {
  let mockNow;

  beforeEach(() => {
    mockNow = vi.spyOn(Date, 'now');
  });

  afterEach(() => {
    mockNow.mockRestore();
  });

  it('does not call onImpression when dwell is under 2 seconds', () => {
    mockNow.mockReturnValueOnce(0).mockReturnValueOnce(1500);
    const onImpression = vi.fn();
    const { result } = renderHook(() => useDwellTracker(onImpression));

    act(() => result.current.startTracking('game-abc'));
    act(() => result.current.stopTracking());

    expect(onImpression).not.toHaveBeenCalled();
  });

  it('calls onImpression with game_id and dwell_time when dwell exceeds 2 seconds', () => {
    mockNow.mockReturnValueOnce(0).mockReturnValueOnce(3200);
    const onImpression = vi.fn();
    const { result } = renderHook(() => useDwellTracker(onImpression));

    act(() => result.current.startTracking('game-abc'));
    act(() => result.current.stopTracking());

    expect(onImpression).toHaveBeenCalledWith({ game_id: 'game-abc', dwell_time: 3200 });
  });

  it('does nothing if stopTracking is called before startTracking', () => {
    const onImpression = vi.fn();
    const { result } = renderHook(() => useDwellTracker(onImpression));

    act(() => result.current.stopTracking());

    expect(onImpression).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
cd client && npm test
```

Expected: 3 tests fail with "useDwellTracker is not a function" or similar.

- [ ] **Step 3: Implement `client/src/hooks/useDwellTracker.js`**

```js
import { useRef, useCallback } from 'react';

export function useDwellTracker(onImpression) {
  const startTime = useRef(null);
  const currentGameId = useRef(null);

  const startTracking = useCallback((gameId) => {
    currentGameId.current = gameId;
    startTime.current = Date.now();
  }, []);

  const stopTracking = useCallback(() => {
    if (startTime.current === null || currentGameId.current === null) return;
    const dwell = Date.now() - startTime.current;
    if (dwell > 2000) {
      onImpression({ game_id: currentGameId.current, dwell_time: dwell });
    }
    startTime.current = null;
    currentGameId.current = null;
  }, [onImpression]);

  return { startTracking, stopTracking };
}
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
cd client && npm test
```

Expected: 3 tests pass.

- [ ] **Step 5: Commit**

```bash
git add client/src/hooks/useDwellTracker.js client/src/__tests__/hooks/useDwellTracker.test.jsx
git commit -m "feat: useDwellTracker hook with tests"
```

---

## Task 15: useGames + useInteractions Hooks

**Files:**
- Create: `client/src/hooks/useGames.js`
- Create: `client/src/hooks/useInteractions.js`

- [ ] **Step 1: Create `client/src/hooks/useGames.js`**

```js
import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '../lib/axios';

export function useGames() {
  return useInfiniteQuery({
    queryKey: ['games'],
    queryFn: ({ pageParam = 1 }) =>
      api
        .get(`/api/recommendations?limit=10&page=${pageParam}`)
        .then((res) => res.data.data),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === 10 ? allPages.length + 1 : undefined,
  });
}
```

- [ ] **Step 2: Create `client/src/hooks/useInteractions.js`**

```js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/axios';

export function useInteractions() {
  const queryClient = useQueryClient();

  const like = useMutation({
    mutationFn: (game_id) => api.post('/api/interactions/like', { game_id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['likedGames'] }),
  });

  const dislike = useMutation({
    mutationFn: (game_id) => api.post('/api/interactions/dislike', { game_id }),
  });

  const impression = useMutation({
    mutationFn: ({ game_id, dwell_time }) =>
      api.post('/api/interactions/impression', { game_id, dwell_time }),
  });

  return { like, dislike, impression };
}
```

- [ ] **Step 3: Commit**

```bash
git add client/src/hooks/useGames.js client/src/hooks/useInteractions.js
git commit -m "feat: useGames and useInteractions hooks"
```

---

## Task 16: Login Page

**Files:**
- Modify: `client/src/pages/LoginPage.jsx`

- [ ] **Step 1: Implement `client/src/pages/LoginPage.jsx`**

```jsx
import { SignIn } from '@clerk/react';

export function LoginPage() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg)',
      backgroundImage: 'var(--scanline)',
    }}>
      <div>
        <h1 style={{
          textAlign: 'center',
          marginBottom: '2rem',
          fontSize: '2rem',
          fontWeight: 800,
          letterSpacing: '-0.02em',
          color: 'var(--accent)',
        }}>
          loop
        </h1>
        <SignIn
          appearance={{
            variables: {
              colorBackground: '#0d1f3c',
              colorPrimary: '#00d4ff',
              colorText: '#ffffff',
              colorTextSecondary: 'rgba(255,255,255,0.6)',
              colorInputBackground: 'rgba(255,255,255,0.05)',
              colorInputText: '#ffffff',
            },
          }}
          routing="hash"
          afterSignInUrl="/"
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Manually test: open `http://localhost:5173/login`**

Expected: Clerk sign-in UI appears with dark theming and blue accent. Social login buttons visible.

- [ ] **Step 3: Commit**

```bash
git add client/src/pages/LoginPage.jsx
git commit -m "feat: LoginPage with Clerk SignIn and dark theme"
```

---

## Task 17: Navbar

**Files:**
- Modify: `client/src/components/Navbar.jsx`
- Create: `client/src/components/Navbar.css`

- [ ] **Step 1: Create `client/src/components/Navbar.css`**

```css
.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  background: linear-gradient(rgba(8,12,20,0.8), transparent);
  pointer-events: none;
}

.navbar__logo {
  font-size: 1.1rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--accent);
  pointer-events: auto;
  text-decoration: none;
}

.navbar__profile {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1.5px solid var(--accent-dim);
  overflow: hidden;
  pointer-events: auto;
  cursor: pointer;
  background: var(--accent-dim);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent);
  font-size: 0.75rem;
}
```

- [ ] **Step 2: Implement `client/src/components/Navbar.jsx`**

```jsx
import { Link, useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/react';
import './Navbar.css';

export function Navbar() {
  const { user } = useUser();
  const navigate = useNavigate();

  return (
    <nav className="navbar">
      <Link to="/" className="navbar__logo">loop</Link>
      <button className="navbar__profile" onClick={() => navigate('/profile')}>
        {user?.imageUrl
          ? <img src={user.imageUrl} alt="profile" width={30} height={30} style={{ objectFit: 'cover' }} />
          : user?.firstName?.[0] ?? '?'
        }
      </button>
    </nav>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add client/src/components/Navbar.jsx client/src/components/Navbar.css
git commit -m "feat: Navbar with logo and profile avatar"
```

---

## Task 18: GamePanel Component

**Files:**
- Create: `client/src/components/GamePanel.jsx`
- Create: `client/src/components/GamePanel.css`

- [ ] **Step 1: Create `client/src/components/GamePanel.css`**

```css
.game-panel {
  position: relative;
  width: 100%;
  height: 100%;
  background: var(--bg);
  overflow: hidden;
}

.game-panel__scanline {
  position: absolute;
  inset: 0;
  background: var(--scanline);
  pointer-events: none;
  z-index: 2;
}

.game-panel__iframe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: none;
  background: var(--bg);
  z-index: 1;
}

.game-panel__placeholder {
  position: absolute;
  inset: 0;
  background: #0a1628;
  z-index: 1;
}

/* Ghost overlay — all UI chrome */
.game-panel__overlay {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
}

/* Bottom-left metadata */
.game-panel__meta {
  position: absolute;
  bottom: 60px;
  left: 14px;
  right: 80px;
  opacity: 0.2;
  transition: opacity 0.25s ease;
}

.game-panel__meta.visible {
  opacity: 1;
}

.game-panel__title {
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: 0.01em;
  color: var(--text);
  text-shadow: 0 1px 4px rgba(0,0,0,0.8);
}

.game-panel__dev {
  font-size: 0.75rem;
  color: var(--accent);
  margin-top: 2px;
}

.game-panel__tags {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  margin-top: 6px;
}

.game-panel__tag {
  font-size: 0.65rem;
  padding: 2px 7px;
  border-radius: 10px;
  border: 1px solid var(--accent-dim);
  color: var(--text-muted);
  letter-spacing: 0.04em;
}

/* Right-side action buttons */
.game-panel__actions {
  position: absolute;
  right: 10px;
  bottom: 80px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  opacity: 0.2;
  pointer-events: none;
  transition: opacity 0.25s ease;
}

.game-panel__actions.visible {
  opacity: 1;
  pointer-events: auto;
}

.game-panel__btn {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
  border: 1.5px solid rgba(255,255,255,0.18);
  background: rgba(0,0,0,0.3);
  color: var(--text);
  transition: transform 0.12s ease, border-color 0.12s ease, background 0.12s ease;
  cursor: pointer;
}

.game-panel__btn:active {
  transform: scale(0.88);
}

.game-panel__btn--liked {
  border-color: var(--accent);
  background: var(--accent-dim);
  color: var(--accent);
}

.game-panel__btn--disliked {
  border-color: rgba(255, 80, 80, 0.6);
  background: rgba(255, 80, 80, 0.12);
  color: rgba(255, 80, 80, 0.8);
}

/* Tap zone: right 25% of screen, full height, invisible */
.game-panel__tap-zone {
  position: absolute;
  right: 0;
  top: 0;
  width: 25%;
  height: 100%;
  z-index: 4;
  cursor: pointer;
}
```

- [ ] **Step 2: Create `client/src/components/GamePanel.jsx`**

```jsx
import { useState, useCallback, useRef, useEffect } from 'react';
import { useInteractions } from '../hooks/useInteractions';
import './GamePanel.css';

// isActive: true for activeIndex-1, activeIndex, activeIndex+1 (controls iframe src)
// Dwell tracking is entirely owned by FeedPage — GamePanel does not call any dwell callbacks.
export function GamePanel({ game, isActive }) {
  const [uiVisible, setUiVisible] = useState(false);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const hideTimer = useRef(null);
  const { like, dislike } = useInteractions();

  const showUI = useCallback(() => {
    setUiVisible(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setUiVisible(false), 3000);
  }, []);

  useEffect(() => {
    return () => clearTimeout(hideTimer.current);
  }, []);

  // Hide UI chrome when slide scrolls off screen
  useEffect(() => {
    if (!isActive) setUiVisible(false);
  }, [isActive]);

  const handleLike = useCallback(() => {
    if (liked) return;
    setLiked(true);
    setDisliked(false);
    like.mutate(game._id);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setUiVisible(false), 3000);
  }, [liked, like, game._id]);

  const handleDislike = useCallback(() => {
    if (disliked) return;
    setDisliked(true);
    setLiked(false);
    dislike.mutate(game._id);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setUiVisible(false), 3000);
  }, [disliked, dislike, game._id]);

  return (
    <div className="game-panel">
      {isActive ? (
        <iframe
          className="game-panel__iframe"
          src={game.iframe_url}
          sandbox="allow-scripts allow-same-origin"
          title={game.title}
          allow="fullscreen"
        />
      ) : (
        <div className="game-panel__placeholder" />
      )}

      <div className="game-panel__scanline" />

      <div className="game-panel__overlay">
        <div className={`game-panel__meta ${uiVisible ? 'visible' : ''}`}>
          <div className="game-panel__title">{game.title}</div>
          {game.developer_name && (
            <div className="game-panel__dev">{game.developer_name}</div>
          )}
          <div className="game-panel__tags">
            {game.genre_tags?.map((tag) => (
              <span key={tag} className="game-panel__tag">{tag}</span>
            ))}
          </div>
        </div>

        <div className={`game-panel__actions ${uiVisible ? 'visible' : ''}`}>
          <button
            className={`game-panel__btn ${liked ? 'game-panel__btn--liked' : ''}`}
            onClick={handleLike}
            aria-label="Like"
          >
            👍
          </button>
          <button
            className={`game-panel__btn ${disliked ? 'game-panel__btn--disliked' : ''}`}
            onClick={handleDislike}
            aria-label="Dislike"
          >
            👎
          </button>
          {game.steam_url && (
            <a
              href={game.steam_url}
              target="_blank"
              rel="noreferrer"
              className="game-panel__btn"
              aria-label="View on Steam"
            >
              🔗
            </a>
          )}
        </div>
      </div>

      {/* Invisible tap zone on right edge to reveal UI */}
      <div className="game-panel__tap-zone" onClick={showUI} />
    </div>
  );
}
```

Note: The `isActive` prop controls iframe activation. Adjacent slides use `isActive` based on `Math.abs(slideIndex - activeIndex) <= 1` — this is computed in FeedPage (Task 19).

- [ ] **Step 3: Commit**

```bash
git add client/src/components/GamePanel.jsx client/src/components/GamePanel.css
git commit -m "feat: GamePanel with ghost idle UI and like/dislike"
```

---

## Task 19: FeedPage

**Files:**
- Modify: `client/src/pages/FeedPage.jsx`
- Create: `client/src/pages/FeedPage.css`

- [ ] **Step 1: Create `client/src/pages/FeedPage.css`**

```css
.feed {
  height: 100vh;
  width: 100%;
  overflow: hidden;
}

.feed .swiper {
  height: 100%;
}

.feed .swiper-slide {
  height: 100vh;
}

.feed__loading,
.feed__error,
.feed__empty {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  font-size: 0.9rem;
}
```

- [ ] **Step 2: Implement `client/src/pages/FeedPage.jsx`**

```jsx
import { useEffect, useState, useCallback } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import { useGames } from '../hooks/useGames';
import { useInteractions } from '../hooks/useInteractions';
import { useDwellTracker } from '../hooks/useDwellTracker';
import { GamePanel } from '../components/GamePanel';
import './FeedPage.css';

export function FeedPage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const { data, fetchNextPage, hasNextPage, isFetching, isError } = useGames();
  const { impression } = useInteractions();

  const { startTracking, stopTracking } = useDwellTracker(
    useCallback((payload) => impression.mutate(payload), [impression])
  );

  const games = data?.pages.flat() ?? [];

  const handleSlideChange = useCallback(
    (swiper) => {
      stopTracking();
      setActiveIndex(swiper.activeIndex);
    },
    [stopTracking]
  );

  useEffect(() => {
    if (games[activeIndex]) {
      startTracking(games[activeIndex]._id);
    }
  }, [activeIndex, games, startTracking]);

  useEffect(() => {
    if (!isFetching && hasNextPage && activeIndex >= games.length - 3) {
      fetchNextPage();
    }
  }, [activeIndex, games.length, fetchNextPage, hasNextPage, isFetching]);

  if (isError) return <div className="feed__error">Failed to load games.</div>;
  if (games.length === 0 && isFetching) return <div className="feed__loading">Loading...</div>;
  if (games.length === 0) return <div className="feed__empty">No games yet.</div>;

  return (
    <div className="feed">
      <Swiper
        direction="vertical"
        slidesPerView={1}
        speed={300}
        onSlideChange={handleSlideChange}
        style={{ height: '100vh' }}
      >
        {games.map((game, index) => (
          <SwiperSlide key={`${game._id}-${index}`}>
            <GamePanel
              game={game}
              isActive={Math.abs(index - activeIndex) <= 1}
            />
          </SwiperSlide>
        ))}
        {isFetching && (
          <SwiperSlide>
            <div className="feed__loading">Loading more...</div>
          </SwiperSlide>
        )}
      </Swiper>
    </div>
  );
}
```

- [ ] **Step 3: Manual smoke test**

With both server and client running (and MongoDB seeded):
```bash
# Seed the database
cd server && node seed.js && cd ..

# Start server
cd server && npm run dev &

# Start client
cd client && npm run dev
```

Open `http://localhost:5173`. Sign in via Clerk. The feed should show game panels. Scrolling vertically should snap to each game. Tapping the right edge of a panel should reveal the like/dislike buttons.

- [ ] **Step 4: Commit**

```bash
git add client/src/pages/FeedPage.jsx client/src/pages/FeedPage.css
git commit -m "feat: FeedPage with Swiper vertical feed, dwell tracking, infinite scroll"
```

---

## Task 20: GameCard + Profile Page

**Files:**
- Create: `client/src/components/GameCard.jsx`
- Create: `client/src/components/GameCard.css`
- Modify: `client/src/pages/ProfilePage.jsx`
- Create: `client/src/pages/ProfilePage.css`

- [ ] **Step 1: Create `client/src/components/GameCard.css`**

```css
.game-card {
  flex-shrink: 0;
  width: 130px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid rgba(0, 212, 255, 0.15);
  background: rgba(0, 212, 255, 0.04);
  cursor: pointer;
  transition: transform 0.15s ease;
}

.game-card:hover {
  transform: scale(1.03);
}

.game-card__thumb {
  width: 100%;
  height: 80px;
  background: #0a1628;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent-dim);
  font-size: 0.6rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.game-card__thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.game-card__body {
  padding: 8px;
}

.game-card__title {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.game-card__dev {
  font-size: 0.65rem;
  color: var(--text-muted);
  margin-top: 2px;
}
```

- [ ] **Step 2: Create `client/src/components/GameCard.jsx`**

```jsx
import './GameCard.css';

export function GameCard({ game }) {
  return (
    <div className="game-card">
      <div className="game-card__thumb">
        {game.thumbnail_url
          ? <img src={game.thumbnail_url} alt={game.title} />
          : <span>no preview</span>
        }
      </div>
      <div className="game-card__body">
        <div className="game-card__title">{game.title}</div>
        {game.developer_name && (
          <div className="game-card__dev">{game.developer_name}</div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create `client/src/pages/ProfilePage.css`**

```css
.profile {
  min-height: 100vh;
  padding: 64px 20px 40px;
  background: var(--bg);
  backgroundImage: var(--scanline);
}

.profile__header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 40px;
}

.profile__avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  border: 2px solid var(--accent-dim);
  object-fit: cover;
  background: var(--accent-dim);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent);
  font-size: 1.5rem;
  font-weight: 700;
  flex-shrink: 0;
}

.profile__info {}

.profile__name {
  font-size: 1.1rem;
  font-weight: 700;
}

.profile__since {
  font-size: 0.75rem;
  color: var(--text-muted);
  margin-top: 2px;
}

.profile__section-title {
  font-size: 0.7rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-bottom: 12px;
}

.profile__shelf {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 8px;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  margin-bottom: 48px;
}

.profile__shelf::-webkit-scrollbar {
  display: none;
}

.profile__empty {
  color: var(--text-muted);
  font-size: 0.85rem;
}

.profile__signout {
  padding: 10px 24px;
  border: 1.5px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  color: var(--text-muted);
  font-size: 0.85rem;
  transition: border-color 0.15s, color 0.15s;
}

.profile__signout:hover {
  border-color: rgba(255, 80, 80, 0.5);
  color: rgba(255, 80, 80, 0.8);
}
```

- [ ] **Step 4: Implement `client/src/pages/ProfilePage.jsx`**

```jsx
import { useUser, useClerk } from '@clerk/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/axios';
import { GameCard } from '../components/GameCard';
import './ProfilePage.css';

function useLikedGames() {
  return useQuery({
    queryKey: ['likedGames'],
    queryFn: () =>
      api
        .get('/api/interactions/liked-games')
        .then((res) => res.data.data),
  });
}

export function ProfilePage() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const navigate = useNavigate();
  const { data: likedGames = [], isLoading } = useLikedGames();

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '';

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="profile">
      <div className="profile__header">
        <div className="profile__avatar">
          {user?.imageUrl
            ? <img src={user.imageUrl} alt="avatar" width={64} height={64} />
            : user?.firstName?.[0] ?? '?'
          }
        </div>
        <div className="profile__info">
          <div className="profile__name">
            {user?.fullName || user?.emailAddresses?.[0]?.emailAddress}
          </div>
          {memberSince && <div className="profile__since">Member since {memberSince}</div>}
        </div>
      </div>

      <div>
        <div className="profile__section-title">Liked Games</div>
        {isLoading ? (
          <div className="profile__empty">Loading...</div>
        ) : likedGames.length === 0 ? (
          <div className="profile__empty">No liked games yet. Start exploring!</div>
        ) : (
          <div className="profile__shelf">
            {likedGames.map((game) => (
              <GameCard key={game._id} game={game} />
            ))}
          </div>
        )}
      </div>

      <button className="profile__signout" onClick={handleSignOut}>
        Sign out
      </button>
    </div>
  );
}
```

- [ ] **Step 5: Add `GET /api/interactions/liked-games` route to the server**

Add to `server/src/routes/interactions.js` (before `module.exports`):

```js
router.get('/liked-games', clerkAuth, async (req, res, next) => {
  try {
    const user = await User.findOne({ clerkUserId: req.auth.userId });
    if (!user) return res.json({ success: true, data: [] });

    const interactions = await Interaction.find({
      user_id: user._id,
      type: 'like',
    })
      .sort({ timestamp: -1 })
      .populate('game_id')
      .lean();

    const data = interactions.map((i) => i.game_id).filter(Boolean);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});
```

- [ ] **Step 6: Add test for liked-games route**

Add to `server/src/__tests__/routes/interactions.test.js`:

```js
describe('GET /api/interactions/liked-games', () => {
  it('returns liked games for the authenticated user', async () => {
    await request(app)
      .post('/api/interactions/like')
      .set('Authorization', 'Bearer fake-token')
      .send({ game_id: game._id });

    const res = await request(app)
      .get('/api/interactions/liked-games')
      .set('Authorization', 'Bearer fake-token');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Test Game');
  });

  it('returns empty array if user has no likes', async () => {
    const res = await request(app)
      .get('/api/interactions/liked-games')
      .set('Authorization', 'Bearer fake-token');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
  });
});
```

- [ ] **Step 7: Run all server tests to confirm pass**

```bash
cd server && npm test
```

Expected: all tests pass.

- [ ] **Step 8: Commit**

```bash
git add client/src/components/GameCard.jsx client/src/components/GameCard.css
git add client/src/pages/ProfilePage.jsx client/src/pages/ProfilePage.css
git add server/src/routes/interactions.js server/src/__tests__/routes/interactions.test.js
git commit -m "feat: ProfilePage with liked games shelf, GameCard, liked-games API"
```

---

## Task 21: README

**Files:**
- Create: `README.md`

- [ ] **Step 1: Create `README.md`**

```markdown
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
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: README with setup, seed, and dev instructions"
```

---

## Task 22: Final Integration Smoke Test

_No new files. Verification only._

- [ ] **Step 1: Run all server tests**

```bash
cd server && npm test
```

Expected: all tests pass, no failures.

- [ ] **Step 2: Run all client tests**

```bash
cd client && npm test
```

Expected: 3 useDwellTracker tests pass.

- [ ] **Step 3: End-to-end manual test**

```bash
# Terminal 1: MongoDB
docker compose -f docker-compose.dev.yml up -d

# Terminal 2: Seed + start server
cd server && npm run seed && npm run dev

# Terminal 3: Start client
cd client && npm run dev
```

Verify the following:
1. `http://localhost:5173/login` shows Clerk sign-in with dark theme
2. After signing in, redirected to `/` feed
3. Games appear as full-screen panels
4. Vertical scroll snaps between panels
5. Tapping the right edge of a panel reveals like/dislike buttons at opacity 1
6. Like button highlights blue on click; a second click is ignored
7. Buttons auto-fade after 3 seconds of inactivity
8. Navigating to `/profile` shows avatar, name, and liked games shelf
9. Sign out returns to `/login`

- [ ] **Step 4: Test prod-parity Docker stack**

```bash
export CLERK_SECRET_KEY=$(grep CLERK_SECRET_KEY server/.env | cut -d '=' -f2)
export VITE_CLERK_PUBLISHABLE_KEY=$(grep VITE_CLERK_PUBLISHABLE_KEY client/.env | cut -d '=' -f2)
docker compose up --build
```

Expected: app accessible at `http://localhost`.

- [ ] **Step 5: Final commit**

```bash
git add -A
git status   # confirm nothing unexpected is staged
git commit -m "chore: final integration verified"
```
