const request = require('supertest');
const fs = require('fs');
const path = require('path');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const { User, Repository, Issue, PullRequest, Counter } = require('../src/models');
const mergeService = require('../src/services/mergeService');

describe('Concurrency & Race Condition Tests', () => {
  let token = '';
  let repo = null;
  let user = null;

  beforeAll(async () => {
    await connectDB('mongodb://127.0.0.1:27017/codespace_test');
    await User.deleteMany({});
    await Repository.deleteMany({});
    await Issue.deleteMany({});
    await PullRequest.deleteMany({});
    await Counter.deleteMany({});

    const authRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Concurrent User',
        username: 'concurrentuser',
        email: 'concurrent@codespace.local',
        password: 'Password123!',
        role: 'owner'
      });
    token = authRes.body.token;
    user = authRes.body.user;

    const repoRes = await request(app)
      .post('/api/v1/repositories')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'concurrency-repo',
        visibility: 'public'
      });
    repo = repoRes.body.repository;

    // Create branch and file
    await request(app)
      .post('/api/v1/repositories/concurrentuser/concurrency-repo/branches')
      .set('Authorization', `Bearer ${token}`)
      .send({ branchName: 'concurrency-branch', fromRef: 'main' });

    await request(app)
      .post('/api/v1/repositories/concurrentuser/concurrency-repo/files')
      .set('Authorization', `Bearer ${token}`)
      .send({
        branch: 'concurrency-branch',
        filePath: 'test.txt',
        content: 'test concurrent merge',
        message: 'feat: add test.txt'
      });
  });

  afterAll(async () => {
    const testDir = path.resolve(__dirname, '../data/git-storage/concurrentuser');
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  it('should generate strictly unique sequential issue numbers under high concurrency', async () => {
    const count = 10;
    const promises = [];

    for (let i = 0; i < count; i++) {
      promises.push(
        request(app)
          .post('/api/v1/repositories/concurrentuser/concurrency-repo/issues')
          .set('Authorization', `Bearer ${token}`)
          .send({ title: `Concurrent Issue #${i + 1}` })
      );
    }

    const responses = await Promise.all(promises);
    const numbers = responses.map((r) => r.body.issue.number);

    expect(numbers.length).toBe(count);

    // Verify all numbers are unique
    const uniqueNumbers = new Set(numbers);
    expect(uniqueNumbers.size).toBe(count);

    // Verify sequential from 1 to count
    const sorted = [...numbers].sort((a, b) => a - b);
    for (let i = 0; i < count; i++) {
      expect(sorted[i]).toBe(i + 1);
    }
  });

  it('should safely handle concurrent merge attempts preventing duplicate merges', async () => {
    // Create PR
    const prRes = await request(app)
      .post('/api/v1/repositories/concurrentuser/concurrency-repo/pulls')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Concurrent PR',
        sourceBranch: 'concurrency-branch',
        targetBranch: 'main'
      });

    const pr = prRes.body.pullRequest;

    // Launch two simultaneous merge requests
    const [merge1, merge2] = await Promise.allSettled([
      request(app)
        .post(`/api/v1/pulls/${pr._id}/merge`)
        .set('Authorization', `Bearer ${token}`)
        .send({ commitMessage: 'Merge attempt 1' }),
      request(app)
        .post(`/api/v1/pulls/${pr._id}/merge`)
        .set('Authorization', `Bearer ${token}`)
        .send({ commitMessage: 'Merge attempt 2' })
    ]);

    // Exactly one should succeed with status 200, the other should fail with 400
    const statuses = [merge1.value.status, merge2.value.status].sort();
    expect(statuses).toEqual([200, 400]);

    // Verify PR state in DB is merged once
    const updatedPR = await PullRequest.findById(pr._id);
    expect(updatedPR.state).toBe('merged');
    expect(updatedPR.mergeMetadata.mergedAt).toBeDefined();
  });
});
