const request = require('supertest');
const fs = require('fs');
const path = require('path');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const { User, Repository, PullRequest, Counter } = require('../src/models');

describe('Pull Request & Code Review Tests', () => {
  let authorToken = '';
  let reviewerToken = '';
  let authorUser = null;
  let reviewerUser = null;
  let repo = null;

  beforeAll(async () => {
    await connectDB('mongodb://127.0.0.1:27017/codespace_test');
    await User.deleteMany({});
    await Repository.deleteMany({});
    await PullRequest.deleteMany({});
    await Counter.deleteMany({});

    // Register author
    const authorRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'PR Author',
        username: 'prauthor',
        email: 'author@codespace.local',
        password: 'Password123!'
      });
    authorToken = authorRes.body.token;
    authorUser = authorRes.body.user;

    // Register reviewer
    const reviewerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'PR Reviewer',
        username: 'prreviewer',
        email: 'reviewer@codespace.local',
        password: 'Password123!',
        role: 'maintainer'
      });
    reviewerToken = reviewerRes.body.token;
    reviewerUser = reviewerRes.body.user;

    // Create repository
    const repoRes = await request(app)
      .post('/api/v1/repositories')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        name: 'pr-demo-repo',
        visibility: 'public'
      });
    repo = repoRes.body.repository;

    // Create a branch in Git
    await request(app)
      .post('/api/v1/repositories/prauthor/pr-demo-repo/branches')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ branchName: 'feature-widget', fromRef: 'main' });

    // Commit a file on feature-widget
    await request(app)
      .post('/api/v1/repositories/prauthor/pr-demo-repo/files')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        branch: 'feature-widget',
        filePath: 'widget.js',
        content: 'export const widget = { active: true };\n',
        message: 'feat: add widget implementation'
      });
  });

  afterAll(async () => {
    const testDir = path.resolve(__dirname, '../data/git-storage/prauthor');
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  it('should reject PR creation if source and target branches are identical', async () => {
    const res = await request(app)
      .post('/api/v1/repositories/prauthor/pr-demo-repo/pulls')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        title: 'Invalid PR',
        sourceBranch: 'main',
        targetBranch: 'main'
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('cannot be the same');
  });

  it('should reject PR creation if source branch does not exist', async () => {
    const res = await request(app)
      .post('/api/v1/repositories/prauthor/pr-demo-repo/pulls')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        title: 'Non-existent branch PR',
        sourceBranch: 'non-existent-branch',
        targetBranch: 'main'
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('does not exist');
  });

  it('should successfully create pull request #1 between feature-widget and main', async () => {
    const res = await request(app)
      .post('/api/v1/repositories/prauthor/pr-demo-repo/pulls')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        title: 'Add widget component',
        description: 'Implements new core widget logic',
        sourceBranch: 'feature-widget',
        targetBranch: 'main',
        requestedReviewers: ['prreviewer']
      });

    expect(res.status).toBe(201);
    expect(res.body.pullRequest.number).toBe(1);
    expect(res.body.pullRequest.sourceSha).toBeDefined();
    expect(res.body.pullRequest.targetSha).toBeDefined();
  });

  it('should forbid PR author from approving their own PR', async () => {
    const pr = await PullRequest.findOne({ number: 1 });
    const res = await request(app)
      .post(`/api/v1/pulls/${pr._id}/reviews`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        state: 'approved',
        summary: 'Looks great to me!'
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('cannot approve their own');
  });

  it('should allow reviewer to submit an approving review', async () => {
    const pr = await PullRequest.findOne({ number: 1 });
    const res = await request(app)
      .post(`/api/v1/pulls/${pr._id}/reviews`)
      .set('Authorization', `Bearer ${reviewerToken}`)
      .send({
        state: 'approved',
        summary: 'Code quality verified. Approved!'
      });

    expect(res.status).toBe(201);
    expect(res.body.review.state).toBe('approved');
    expect(res.body.review.reviewer.username).toBe('prreviewer');
  });

  it('should allow inline diff comment on line of code and resolve it', async () => {
    const pr = await PullRequest.findOne({ number: 1 });

    // Add inline comment
    const commentRes = await request(app)
      .post(`/api/v1/pulls/${pr._id}/comments`)
      .set('Authorization', `Bearer ${reviewerToken}`)
      .send({
        filePath: 'widget.js',
        line: 1,
        side: 'RIGHT',
        body: 'Consider adding TypeScript typings for widget'
      });

    expect(commentRes.status).toBe(201);
    expect(commentRes.body.inlineComment.filePath).toBe('widget.js');
    expect(commentRes.body.inlineComment.isResolved).toBe(false);

    // Resolve comment thread
    const resolveRes = await request(app)
      .patch(`/api/v1/pulls/comments/${commentRes.body.inlineComment._id}/resolve`)
      .set('Authorization', `Bearer ${authorToken}`);

    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.comment.isResolved).toBe(true);
  });
});
