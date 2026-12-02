const request = require('supertest');
const fs = require('fs');
const path = require('path');
const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const { User, Repository, Issue, Counter } = require('../src/models');

describe('Issue Tracker Tests', () => {
  let token = '';
  let repo = null;
  let issue1Id = null;

  beforeAll(async () => {
    await connectDB('mongodb://127.0.0.1:27017/codespace_test');

    const authRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Issue Tester',
        username: 'issuetester',
        email: 'issues@codespace.local',
        password: 'Password123!'
      });
    token = authRes.body.token;

    const repoRes = await request(app)
      .post('/api/v1/repositories')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'issue-tracker-repo',
        visibility: 'public'
      });
    repo = repoRes.body.repository;
  });

  afterAll(async () => {
    const testDir = path.resolve(__dirname, '../data/git-storage/issuetester');
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  it('should create issue with sequential atomic number 1', async () => {
    const res = await request(app)
      .post('/api/v1/repositories/issuetester/issue-tracker-repo/issues')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'First Bug Report',
        description: 'Encountered unexpected behavior on login',
        labels: ['bug', 'frontend']
      });

    expect(res.status).toBe(201);
    expect(res.body.issue.number).toBe(1);
    expect(res.body.issue.title).toBe('First Bug Report');
    expect(res.body.issue.state).toBe('open');
    issue1Id = res.body.issue._id;
  });

  it('should assign sequential number 2 to second issue', async () => {
    const res = await request(app)
      .post('/api/v1/repositories/issuetester/issue-tracker-repo/issues')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Feature Request: Dark Mode',
        description: 'Please add dark mode option',
        labels: ['enhancement']
      });

    expect(res.status).toBe(201);
    expect(res.body.issue.number).toBe(2);
  });

  it('should add comment to issue', async () => {
    const res = await request(app)
      .post(`/api/v1/issues/${issue1Id}/comments`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        body: 'I am investigating this issue now.'
      });

    expect(res.status).toBe(201);
    expect(res.body.comment.body).toBe('I am investigating this issue now.');
  });

  it('should close and reopen issue', async () => {
    // Close issue
    const closeRes = await request(app)
      .patch(`/api/v1/issues/${issue1Id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ state: 'closed' });

    expect(closeRes.status).toBe(200);
    expect(closeRes.body.issue.state).toBe('closed');
    expect(closeRes.body.issue.closedAt).toBeDefined();

    // Reopen issue
    const reopenRes = await request(app)
      .patch(`/api/v1/issues/${issue1Id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ state: 'open' });

    expect(reopenRes.status).toBe(200);
    expect(reopenRes.body.issue.state).toBe('open');
  });

  it('should filter issues by state', async () => {
    const res = await request(app)
      .get('/api/v1/repositories/issuetester/issue-tracker-repo/issues?state=open');

    expect(res.status).toBe(200);
    expect(res.body.issues.length).toBe(2);
    expect(res.body.openCount).toBe(2);
  });
});
