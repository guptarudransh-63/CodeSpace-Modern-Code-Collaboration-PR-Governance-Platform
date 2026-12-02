const request = require('supertest');
const fs = require('fs');
const path = require('path');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const { User, Repository, PullRequest, MergeRecord, Counter } = require('../src/models');
const gitService = require('../src/services/gitService');

describe('Git Merge Correctness & Conflict Detection Tests', () => {
  let token = '';
  let repo = null;

  beforeAll(async () => {
    await connectDB('mongodb://127.0.0.1:27017/codespace_test');
    await User.deleteMany({});
    await Repository.deleteMany({});
    await PullRequest.deleteMany({});
    await MergeRecord.deleteMany({});
    await Counter.deleteMany({});

    const authRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Merge Master',
        username: 'mergemaster',
        email: 'merge@codespace.local',
        password: 'Password123!',
        role: 'owner'
      });
    token = authRes.body.token;

    const repoRes = await request(app)
      .post('/api/v1/repositories')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'conflict-test-repo',
        visibility: 'public'
      });
    repo = repoRes.body.repository;
  });

  afterAll(async () => {
    const testDir = path.resolve(__dirname, '../data/git-storage/mergemaster');
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  it('should successfully merge a non-conflicting branch into main and record MergeRecord', async () => {
    // Create branch-a
    await request(app)
      .post('/api/v1/repositories/mergemaster/conflict-test-repo/branches')
      .set('Authorization', `Bearer ${token}`)
      .send({ branchName: 'branch-a', fromRef: 'main' });

    // Commit file-a.txt on branch-a
    await request(app)
      .post('/api/v1/repositories/mergemaster/conflict-test-repo/files')
      .set('Authorization', `Bearer ${token}`)
      .send({
        branch: 'branch-a',
        filePath: 'file-a.txt',
        content: 'Content of File A',
        message: 'feat: add file A'
      });

    // Create PR
    const prRes = await request(app)
      .post('/api/v1/repositories/mergemaster/conflict-test-repo/pulls')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Add File A',
        sourceBranch: 'branch-a',
        targetBranch: 'main'
      });

    const prId = prRes.body.pullRequest._id;

    // Merge PR
    const mergeRes = await request(app)
      .post(`/api/v1/pulls/${prId}/merge`)
      .set('Authorization', `Bearer ${token}`)
      .send({ commitMessage: 'Merge branch-a into main' });

    expect(mergeRes.status).toBe(200);
    expect(mergeRes.body.success).toBe(true);
    expect(mergeRes.body.resultingSha).toBeDefined();

    // Verify file-a.txt exists on main now
    const treeRes = await request(app)
      .get('/api/v1/repositories/mergemaster/conflict-test-repo/tree?ref=main');
    expect(treeRes.body.tree.some((t) => t.name === 'file-a.txt')).toBe(true);

    // Verify MergeRecord created in DB
    const record = await MergeRecord.findOne({ pullRequest: prId });
    expect(record).toBeDefined();
    expect(record.resultingSha).toBe(mergeRes.body.resultingSha);
  });

  it('should detect merge conflicts and reject merge when branches conflict', async () => {
    // Create branch-b and branch-c from main
    await request(app)
      .post('/api/v1/repositories/mergemaster/conflict-test-repo/branches')
      .set('Authorization', `Bearer ${token}`)
      .send({ branchName: 'branch-b', fromRef: 'main' });

    await request(app)
      .post('/api/v1/repositories/mergemaster/conflict-test-repo/branches')
      .set('Authorization', `Bearer ${token}`)
      .send({ branchName: 'branch-c', fromRef: 'main' });

    // Modify shared.txt on branch-b
    await request(app)
      .post('/api/v1/repositories/mergemaster/conflict-test-repo/files')
      .set('Authorization', `Bearer ${token}`)
      .send({
        branch: 'branch-b',
        filePath: 'shared.txt',
        content: 'Version B of shared text',
        message: 'feat: branch B version'
      });

    // Modify shared.txt on branch-c differently
    await request(app)
      .post('/api/v1/repositories/mergemaster/conflict-test-repo/files')
      .set('Authorization', `Bearer ${token}`)
      .send({
        branch: 'branch-c',
        filePath: 'shared.txt',
        content: 'Version C conflicting lines',
        message: 'feat: branch C version'
      });

    // Merge branch-b into main first
    const prB = await request(app)
      .post('/api/v1/repositories/mergemaster/conflict-test-repo/pulls')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Merge Branch B',
        sourceBranch: 'branch-b',
        targetBranch: 'main'
      });

    await request(app)
      .post(`/api/v1/pulls/${prB.body.pullRequest._id}/merge`)
      .set('Authorization', `Bearer ${token}`)
      .send({});

    // Now create PR for branch-c into main (which now conflicts with branch-b's commit)
    const prC = await request(app)
      .post('/api/v1/repositories/mergemaster/conflict-test-repo/pulls')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Merge Branch C (Conflicts)',
        sourceBranch: 'branch-c',
        targetBranch: 'main'
      });

    // Check merge eligibility
    const eligRes = await request(app)
      .get(`/api/v1/pulls/${prC.body.pullRequest._id}/merge-eligibility`)
      .set('Authorization', `Bearer ${token}`);

    expect(eligRes.status).toBe(200);
    expect(eligRes.body.eligibility.canMerge).toBe(false);
    expect(eligRes.body.eligibility.conflicts).toBe(true);
    expect(eligRes.body.eligibility.reasons.some((r) => r.includes('conflict'))).toBe(true);

    // Attempting to merge directly must fail with 400
    const mergeAttempt = await request(app)
      .post(`/api/v1/pulls/${prC.body.pullRequest._id}/merge`)
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(mergeAttempt.status).toBe(400);
    expect(mergeAttempt.body.message).toContain('conflict');
  });
});
