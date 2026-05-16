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
