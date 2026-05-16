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

  it('returns 400 for malformed id', async () => {
    const res = await request(app).get('/api/games/not-a-valid-id');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns game by id', async () => {
    const game = await Game.create({ title: 'Test Game', iframe_url: 'https://example.com' });
    const res = await request(app).get(`/api/games/${game._id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Test Game');
  });
});
