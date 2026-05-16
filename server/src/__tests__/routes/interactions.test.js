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
