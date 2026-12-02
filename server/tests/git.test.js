const request = require('supertest');
const fs = require('fs');
const path = require('path');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const { User, Repository } = require('../src/models');

describe('Git Engine & Code Browsing Tests', () => {
  let token = '';
  let user = null;

  beforeAll(async () => {
    await connectDB('mongodb://127.0.0.1:27017/codespace_test');
    await User.deleteMany({});
    await Repository.deleteMany({});

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Dev Tester',
        username: 'devtester',
        email: 'dev@codespace.local',
        password: 'Password123!',
        role: 'owner'
      });

    token = res.body.token;
    user = res.body.user;
  });

  afterAll(async () => {
    // Clean up created git repos in test
    const testDir = path.resolve(__dirname, '../data/git-storage/devtester');
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  it('should initialize a real Git repository on disk', async () => {
    const res = await request(app)
      .post('/api/v1/repositories')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'test-repo',
        description: 'Test repository for Git engine',
        visibility: 'public',
        defaultBranch: 'main',
        initReadme: true
      });

    expect(res.status).toBe(201);
    expect(res.body.repository.gitPath).toBeDefined();
    expect(fs.existsSync(res.body.repository.gitPath)).toBe(true);
  });

  it('should list branches and include default branch', async () => {
    const res = await request(app)
      .get('/api/v1/repositories/devtester/test-repo/branches');

    expect(res.status).toBe(200);
    expect(res.body.branches.length).toBeGreaterThanOrEqual(1);
    expect(res.body.branches.some((b) => b.name === 'main')).toBe(true);
  });

  it('should create a new branch from main', async () => {
    const res = await request(app)
      .post('/api/v1/repositories/devtester/test-repo/branches')
      .set('Authorization', `Bearer ${token}`)
      .send({
        branchName: 'feature-api',
        fromRef: 'main'
      });

    expect(res.status).toBe(201);
    expect(res.body.branch.name).toBe('feature-api');
    expect(res.body.branch.commitSha).toBeDefined();
  });

  it('should get commit history for branch', async () => {
    const res = await request(app)
      .get('/api/v1/repositories/devtester/test-repo/commits?ref=main');

    expect(res.status).toBe(200);
    expect(res.body.commits.length).toBeGreaterThanOrEqual(1);
    expect(res.body.commits[0].message).toBe('Initial commit');
  });

  it('should browse tree entries at root', async () => {
    const res = await request(app)
      .get('/api/v1/repositories/devtester/test-repo/tree?ref=main');

    expect(res.status).toBe(200);
    expect(res.body.tree.some((t) => t.name === 'README.md')).toBe(true);
  });

  it('should view file content blob', async () => {
    const res = await request(app)
      .get('/api/v1/repositories/devtester/test-repo/blob?ref=main&path=README.md');

    expect(res.status).toBe(200);
    expect(res.body.blob.content).toContain('test-repo');
  });

  it('should commit a new file to feature branch and generate diff', async () => {
    const commitRes = await request(app)
      .post('/api/v1/repositories/devtester/test-repo/files')
      .set('Authorization', `Bearer ${token}`)
      .send({
        branch: 'feature-api',
        filePath: 'server.js',
        content: 'console.log("Hello from feature branch");\n',
        message: 'feat: add server.js entrypoint'
      });

    expect(commitRes.status).toBe(200);
    expect(commitRes.body.commitSha).toBeDefined();

    // Check diff between main and feature-api
    const diffRes = await request(app)
      .get('/api/v1/repositories/devtester/test-repo/diff?base=main&head=feature-api');

    expect(diffRes.status).toBe(200);
    expect(diffRes.body.diff.files.length).toBe(1);
    expect(diffRes.body.diff.files[0].filePath).toBe('server.js');
    expect(diffRes.body.diff.totalAdditions).toBeGreaterThan(0);
  });
});
