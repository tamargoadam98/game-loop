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
