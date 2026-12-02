const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const { User, Repository } = require('../src/models');

describe('Auth & Permission Tests', () => {
  let ownerToken = '';
  let contributorToken = '';
  let ownerUser = null;
  let contributorUser = null;

  beforeAll(async () => {
    await connectDB('mongodb://127.0.0.1:27017/codespace_test');
    await User.deleteMany({});
    await Repository.deleteMany({});

    // Register repo owner
    const resOwner = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Alice Owner',
        username: 'alice',
        email: 'alice@codespace.local',
        password: 'Password123!',
        role: 'owner'
      });
    expect(resOwner.status).toBe(201);
    ownerToken = resOwner.body.token;
    ownerUser = resOwner.body.user;

    // Register contributor
    const resContributor = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Bob Contributor',
        username: 'bob',
        email: 'bob@codespace.local',
        password: 'Password123!',
        role: 'contributor'
      });
    expect(resContributor.status).toBe(201);
    contributorToken = resContributor.body.token;
    contributorUser = resContributor.body.user;
  });

  afterAll(async () => {
    // Keep connection alive for other test suites
  });

  it('should login user and return user info with token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        login: 'alice',
        password: 'Password123!'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.username).toBe('alice');
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('should reject invalid credentials with 401', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        login: 'alice',
        password: 'WrongPassword'
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should return 401 for unauthorized access to /auth/me', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('should return user info when authenticated via token', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe('alice');
  });

  it('should prevent unauthorized users from accessing private repository', async () => {
    // Create a private repository as Alice
    const repoRes = await request(app)
      .post('/api/v1/repositories')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'secret-service',
        visibility: 'private',
        description: 'Super secret private repo'
      });

    expect(repoRes.status).toBe(201);

    // Unauthenticated user cannot read private repo
    const unauthRes = await request(app).get('/api/v1/repositories/alice/secret-service');
    expect(unauthRes.status).toBe(401);

    // Another non-collaborator user cannot read private repo
    const forbiddenRes = await request(app)
      .get('/api/v1/repositories/alice/secret-service')
      .set('Authorization', `Bearer ${contributorToken}`);
    expect(forbiddenRes.status).toBe(403);

    // Owner can access private repo
    const ownerAccessRes = await request(app)
      .get('/api/v1/repositories/alice/secret-service')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(ownerAccessRes.status).toBe(200);
    expect(ownerAccessRes.body.repository.name).toBe('secret-service');
  });
});
