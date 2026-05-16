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
