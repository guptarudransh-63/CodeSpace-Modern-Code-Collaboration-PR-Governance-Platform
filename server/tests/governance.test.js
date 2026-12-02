const request = require('supertest');
const fs = require('fs');
const path = require('path');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const {
  User,
  Repository,
  PullRequest,
  PullRequestReview,
  BranchProtectionRule,
  CheckRun,
  Counter
} = require('../src/models');
const governanceEngine = require('../src/services/governanceEngine');

describe('Pull Request Governance Engine Tests', () => {
  let ownerToken = '';
  let reviewerToken = '';
  let ownerUser = null;
  let reviewerUser = null;
  let repo = null;
  let pullRequest = null;

  beforeAll(async () => {
    await connectDB('mongodb://127.0.0.1:27017/codespace_test');
    await User.deleteMany({});
    await Repository.deleteMany({});
    await PullRequest.deleteMany({});
    await PullRequestReview.deleteMany({});
    await BranchProtectionRule.deleteMany({});
    await CheckRun.deleteMany({});
    await Counter.deleteMany({});

    // Register owner
    const ownerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Gov Owner',
        username: 'govowner',
        email: 'govowner@codespace.local',
        password: 'Password123!',
        role: 'owner'
      });
    ownerToken = ownerRes.body.token;
    ownerUser = ownerRes.body.user;

    // Register reviewer
    const reviewerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Gov Reviewer',
        username: 'govreviewer',
        email: 'govreviewer@codespace.local',
        password: 'Password123!',
        role: 'maintainer'
      });
    reviewerToken = reviewerRes.body.token;
    reviewerUser = reviewerRes.body.user;

    // Create repo
    const repoRes = await request(app)
      .post('/api/v1/repositories')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'governance-demo',
        visibility: 'public'
      });
    repo = repoRes.body.repository;

    // Create branch feature-x
    await request(app)
      .post('/api/v1/repositories/govowner/governance-demo/branches')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ branchName: 'feature-x', fromRef: 'main' });

    // Commit file to feature-x
    await request(app)
      .post('/api/v1/repositories/govowner/governance-demo/files')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        branch: 'feature-x',
        filePath: 'feature.js',
        content: 'const x = 42;\n',
        message: 'feat: add feature X'
      });

    // Create PR #1
    const prRes = await request(app)
      .post('/api/v1/repositories/govowner/governance-demo/pulls')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Feature X Pull Request',
        sourceBranch: 'feature-x',
        targetBranch: 'main'
      });
    pullRequest = prRes.body.pullRequest;
  });

  afterAll(async () => {
    const testDir = path.resolve(__dirname, '../data/git-storage/govowner');
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  it('should configure branch protection rule requiring 1 approval and "build" check', async () => {
    const res = await request(app)
      .post('/api/v1/repositories/govowner/governance-demo/branch-protection')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        pattern: 'main',
        requiredApprovalsCount: 1,
        dismissStaleReviewsOnPush: true,
        requireUpToDateBranch: true,
        requiredChecks: ['build'],
        restrictMergeToRoles: ['owner', 'maintainer']
      });

    expect(res.status).toBe(201);
    expect(res.body.rule.requiredApprovalsCount).toBe(1);
    expect(res.body.rule.requiredChecks).toContain('build');
  });

  it('should block merge when approvals and checks are missing', async () => {
    // Reset check to in_progress to test pending check requirement
    await CheckRun.findOneAndUpdate(
      { pullRequest: pullRequest._id, name: 'build' },
      { status: 'in_progress', conclusion: null }
    );

    const res = await request(app)
      .get(`/api/v1/pulls/${pullRequest._id}/merge-eligibility`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.eligibility.canMerge).toBe(false);
    expect(res.body.eligibility.requiredApprovals).toBe(1);
    expect(res.body.eligibility.currentApprovals).toBe(0);
    expect(res.body.eligibility.reasons.some((r) => r.includes('approving review'))).toBe(true);
    expect(res.body.eligibility.reasons.some((r) => r.includes('Required check "build"'))).toBe(true);
  });

  it('should block merge when changes are requested by reviewer', async () => {
    await request(app)
      .post(`/api/v1/pulls/${pullRequest._id}/reviews`)
      .set('Authorization', `Bearer ${reviewerToken}`)
      .send({
        state: 'changes_requested',
        summary: 'Please add unit tests for feature X'
      });

    const res = await request(app)
      .get(`/api/v1/pulls/${pullRequest._id}/merge-eligibility`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.eligibility.canMerge).toBe(false);
    expect(res.body.eligibility.reasons.some((r) => r.includes('Changes have been requested'))).toBe(true);
  });

  it('should allow merge once approved and required checks pass', async () => {
    // Reviewer approves PR
    await request(app)
      .post(`/api/v1/pulls/${pullRequest._id}/reviews`)
      .set('Authorization', `Bearer ${reviewerToken}`)
      .send({
        state: 'approved',
        summary: 'Changes addressed. Approved!'
      });

    // Pass the required 'build' check for current source SHA
    await CheckRun.findOneAndUpdate(
      { pullRequest: pullRequest._id, name: 'build' },
      { status: 'completed', conclusion: 'success', completedAt: new Date() },
      { upsert: true, new: true }
    );

    const res = await request(app)
      .get(`/api/v1/pulls/${pullRequest._id}/merge-eligibility`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.eligibility.canMerge).toBe(true);
    expect(res.body.eligibility.reasons.length).toBe(0);
    expect(res.body.eligibility.currentApprovals).toBe(1);
  });

  it('should invalidate approvals as stale when new commit is pushed to source branch', async () => {
    // Commit a new change to feature-x
    const commitRes = await request(app)
      .post('/api/v1/repositories/govowner/governance-demo/files')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        branch: 'feature-x',
        filePath: 'feature.js',
        content: 'const x = 99;\n',
        message: 'fix: update value to 99'
      });

    expect(commitRes.status).toBe(200);

    // Update PR sourceSha in DB to simulate push
    await PullRequest.findByIdAndUpdate(pullRequest._id, { sourceSha: commitRes.body.commitSha });
    const freshPR = await PullRequest.findById(pullRequest._id);

    const res = await governanceEngine.evaluateMergeEligibility(freshPR, repo, ownerUser);

    expect(res.canMerge).toBe(false);
    expect(res.staleApprovalStatus).toBe(true);
    expect(res.reasons.some((r) => r.includes('approvals are stale'))).toBe(true);
  });
});
