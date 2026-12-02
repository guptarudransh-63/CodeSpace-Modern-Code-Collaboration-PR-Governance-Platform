const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const { connectDB, disconnectDB } = require('../src/config/db');
const {
  User,
  Organization,
  OrgMembership,
  Repository,
  RepositoryCollaborator,
  BranchProtectionRule,
  Issue,
  PullRequest,
  PullRequestReview,
  ReviewComment,
  CheckRun,
  ActivityEvent,
  Counter
} = require('../src/models');
const gitService = require('../src/services/gitService');

const seed = async () => {
  console.log('[Seed] Starting CodeSpace database seeding...');
  await connectDB();

  // Clean existing data
  await User.deleteMany({});
  await Organization.deleteMany({});
  await OrgMembership.deleteMany({});
  await Repository.deleteMany({});
  await RepositoryCollaborator.deleteMany({});
  await BranchProtectionRule.deleteMany({});
  await Issue.deleteMany({});
  await PullRequest.deleteMany({});
  await PullRequestReview.deleteMany({});
  await ReviewComment.deleteMany({});
  await CheckRun.deleteMany({});
  await ActivityEvent.deleteMany({});
  await Counter.deleteMany({});

  const salt = await bcrypt.genSalt(10);
  const defaultPasswordHash = await bcrypt.hash('CodeSpace2026!', salt);

  // 1. Create Users
  const ashish = await User.create({
    name: 'Ashish Gupta',
    username: 'ashish',
    email: 'ashish@codespace.local',
    passwordHash: defaultPasswordHash,
    role: 'owner',
    biography: 'Full-stack systems architect & open source maintainer.',
    avatar: 'https://api.dicebear.com/8.x/identicon/svg?seed=ashish'
  });

  const sarah = await User.create({
    name: 'Sarah Chen',
    username: 'sarah',
    email: 'sarah@codespace.local',
    passwordHash: defaultPasswordHash,
    role: 'maintainer',
    biography: 'Staff Engineer working on distributed systems, review enthusiast.',
    avatar: 'https://api.dicebear.com/8.x/identicon/svg?seed=sarah'
  });

  const elena = await User.create({
    name: 'Elena Rostova',
    username: 'elena',
    email: 'elena@codespace.local',
    passwordHash: defaultPasswordHash,
    role: 'contributor',
    biography: 'Frontend developer and UI performance optimizer.',
    avatar: 'https://api.dicebear.com/8.x/identicon/svg?seed=elena'
  });

  const alex = await User.create({
    name: 'Alex Johnson',
    username: 'alex',
    email: 'alex@codespace.local',
    passwordHash: defaultPasswordHash,
    role: 'readonly',
    biography: 'Product researcher and code explorer.',
    avatar: 'https://api.dicebear.com/8.x/identicon/svg?seed=alex'
  });

  console.log('[Seed] Created demo users (ashish, sarah, elena, alex)');

  // 2. Create Organization
  const octocorp = await Organization.create({
    name: 'OctoCorp Cloud Services',
    slug: 'octocorp',
    description: 'Enterprise open-source cloud infrastructure and microservices.',
    owner: ashish._id,
    avatar: 'https://api.dicebear.com/8.x/identicon/svg?seed=octocorp'
  });

  await OrgMembership.create([
    { organization: octocorp._id, user: ashish._id, role: 'owner' },
    { organization: octocorp._id, user: sarah._id, role: 'admin' },
    { organization: octocorp._id, user: elena._id, role: 'member' }
  ]);

  console.log('[Seed] Created organization "octocorp"');

  // 3. Create Repositories
  // Clean git directory if exists
  const ashishRepoPath = gitService.getRepoPath('ashish', 'codespace-engine');
  if (fs.existsSync(ashishRepoPath)) {
    fs.rmSync(ashishRepoPath, { recursive: true, force: true });
  }

  await gitService.initRepo(ashishRepoPath, {
    defaultBranch: 'main',
    initReadme: true,
    readmeTitle: 'CodeSpace Engine',
    description: 'High-performance Git collaboration and governance engine with branch protection rules.',
    authorName: 'Ashish Gupta',
    authorEmail: 'ashish@codespace.local'
  });

  const repo1 = await Repository.create({
    name: 'codespace-engine',
    slug: 'codespace-engine',
    owner: ashish._id,
    ownerType: 'User',
    description: 'High-performance Git collaboration and governance engine with branch protection rules.',
    visibility: 'public',
    defaultBranch: 'main',
    gitPath: ashishRepoPath,
    topics: ['git', 'collaboration', 'governance', 'nodejs', 'react'],
    starsCount: 42,
    forksCount: 7
  });

  await RepositoryCollaborator.create([
    { repository: repo1._id, user: ashish._id, role: 'owner' },
    { repository: repo1._id, user: sarah._id, role: 'maintainer' },
    { repository: repo1._id, user: elena._id, role: 'contributor' },
    { repository: repo1._id, user: alex._id, role: 'readonly' }
  ]);

  // Add source files to codespace-engine on main
  await gitService.commitFile(ashishRepoPath, {
    branch: 'main',
    filePath: 'src/index.js',
    content: `/**
 * CodeSpace Engine Core
 */
const express = require('express');
const app = express();

app.get('/metrics', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

module.exports = app;
`,
    message: 'feat: add express server entrypoint and basic metrics route',
    authorName: 'Ashish Gupta',
    authorEmail: 'ashish@codespace.local'
  });

  await gitService.commitFile(ashishRepoPath, {
    branch: 'main',
    filePath: 'src/utils.js',
    content: `export function sanitizeBranch(name) {
  return name.replace(/[^a-zA-Z0-9_\\-\\.]/g, '-');
}

export function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
`,
    message: 'feat: add sanitizeBranch and formatBytes utilities',
    authorName: 'Ashish Gupta',
    authorEmail: 'ashish@codespace.local'
  });

  // Create branch: feature/metrics
  await gitService.createBranch(ashishRepoPath, 'feature/metrics', 'main');
  await gitService.commitFile(ashishRepoPath, {
    branch: 'feature/metrics',
    filePath: 'src/metrics.js',
    content: `/**
 * Redis-backed Metrics Aggregator
 */
export class MetricsBuffer {
  constructor(options = {}) {
    this.bufferSize = options.bufferSize || 1000;
    this.queue = [];
  }

  record(metricName, value, tags = {}) {
    this.queue.push({ metricName, value, tags, timestamp: Date.now() });
    if (this.queue.length >= this.bufferSize) {
      this.flush();
    }
  }

  flush() {
    const batch = [...this.queue];
    this.queue = [];
    return batch;
  }
}
`,
    message: 'feat(metrics): add high-throughput in-memory buffer for metrics flush',
    authorName: 'Elena Rostova',
    authorEmail: 'elena@codespace.local'
  });

  // Create branch: bugfix/cache-leak
  await gitService.createBranch(ashishRepoPath, 'bugfix/cache-leak', 'main');
  await gitService.commitFile(ashishRepoPath, {
    branch: 'bugfix/cache-leak',
    filePath: 'src/cache.js',
    content: `export class LRUCache {
  constructor(limit = 500) {
    this.limit = limit;
    this.cache = new Map();
  }

  get(key) {
    if (!this.cache.has(key)) return null;
    const value = this.cache.get(key);
    this.cache.delete(key);
    this.cache.set(key, value);
    return value;
  }

  set(key, value) {
    if (this.cache.has(key)) this.cache.delete(key);
    else if (this.cache.size >= this.limit) {
      this.cache.delete(this.cache.keys().next().value);
    }
    this.cache.set(key, value);
  }
}
`,
    message: 'fix(cache): add explicit upper bound limit and LRU eviction',
    authorName: 'Sarah Chen',
    authorEmail: 'sarah@codespace.local'
  });

  // 4. Configure Branch Protection for codespace-engine
  const protectionRule = await BranchProtectionRule.create({
    repository: repo1._id,
    pattern: 'main',
    requiredApprovalsCount: 1,
    dismissStaleReviewsOnPush: true,
    requireUpToDateBranch: true,
    requiredChecks: ['build', 'unit-tests', 'lint'],
    restrictMergeToRoles: ['owner', 'maintainer'],
    preventForcePush: true,
    preventDeletion: true,
    allowAdminBypass: true
  });

  console.log('[Seed] Configured branch protection rules on main');

  // 5. Create Issues
  const issue1Num = await Counter.getNextSequence(repo1._id, 'issue');
  const issue1 = await Issue.create({
    repository: repo1._id,
    number: issue1Num,
    title: 'Memory profiling shows unbounded cache growth in high-load clusters',
    description: `### Problem Description\nUnder sustained request rates exceeding 10,000 req/sec, the in-memory cache experiences unbounded memory growth leading to garbage collection pauses.\n\n### Steps to Reproduce\n1. Run benchmark script \`npm run bench\`\n2. Inspect heap snapshots after 10 minutes\n\n### Suggested Fix\nImplement a bounded LRU eviction policy with strict memory ceilings.`,
    author: ashish._id,
    assignees: [sarah._id],
    labels: ['bug', 'performance', 'critical'],
    milestone: 'v1.1.0',
    state: 'open',
    comments: [
      {
        author: sarah._id,
        body: 'I have verified this behavior with a heap profile. I have opened branch `bugfix/cache-leak` to cap the map size.'
      }
    ]
  });

  const issue2Num = await Counter.getNextSequence(repo1._id, 'issue');
  const issue2 = await Issue.create({
    repository: repo1._id,
    number: issue2Num,
    title: 'Add real-time webhook dispatcher with HMAC signature verification',
    description: `We need an event dispatching queue that sends HTTP POST payloads with \`X-CodeSpace-Signature-256\` headers for repository push, PR merge, and issue events.`,
    author: elena._id,
    assignees: [ashish._id],
    labels: ['feature', 'security'],
    milestone: 'v1.2.0',
    state: 'open'
  });

  console.log('[Seed] Created issues #1 and #2');

  // 6. Create Pull Requests
  const pr1SourceSha = await gitService.getRefSha(ashishRepoPath, 'feature/metrics');
  const pr1TargetSha = await gitService.getRefSha(ashishRepoPath, 'main');
  const pr1Num = await Counter.getNextSequence(repo1._id, 'pull_request');

  const pr1 = await PullRequest.create({
    repository: repo1._id,
    number: pr1Num,
    title: 'Implement Redis-backed metrics aggregation buffer',
    description: `### Overview\nThis pull request implements the \`MetricsBuffer\` in \`src/metrics.js\` to batch metrics flushes, eliminating per-event network I/O.\n\nCloses #${issue2Num}`,
    author: elena._id,
    sourceBranch: 'feature/metrics',
    targetBranch: 'main',
    sourceSha: pr1SourceSha,
    targetSha: pr1TargetSha,
    state: 'open',
    requestedReviewers: [sarah._id],
    labels: ['feature', 'ready-for-review'],
    comments: [
      {
        author: elena._id,
        body: 'Automated test suite has passed. Ready for review!'
      }
    ],
    timeline: [
      {
        actor: elena._id,
        type: 'created',
        metadata: { title: 'Implement Redis-backed metrics aggregation buffer' }
      },
      {
        actor: elena._id,
        type: 'reviewer_requested',
        metadata: { reviewer: 'sarah' }
      }
    ]
  });

  // Reviews on PR1
  const review1 = await PullRequestReview.create({
    pullRequest: pr1._id,
    reviewer: sarah._id,
    state: 'approved',
    commitSha: pr1SourceSha,
    summary: 'Excellent work on the buffering abstraction. All edge cases handled cleanly!'
  });

  await ReviewComment.create({
    pullRequest: pr1._id,
    review: review1._id,
    author: sarah._id,
    filePath: 'src/metrics.js',
    line: 8,
    side: 'RIGHT',
    commitSha: pr1SourceSha,
    body: 'Great default bufferSize value. Matches our production recommendations.'
  });

  // Automated checks on PR1 (all passed)
  await CheckRun.create([
    {
      pullRequest: pr1._id,
      commitSha: pr1SourceSha,
      name: 'build',
      status: 'completed',
      conclusion: 'success',
      startedAt: new Date(Date.now() - 100000),
      completedAt: new Date(Date.now() - 80000),
      summary: 'Build succeeded with zero errors [Automated Runner]',
      logs: 'vite build finished in 1.12s\nOutput: dist/assets/index.js (142 KB)'
    },
    {
      pullRequest: pr1._id,
      commitSha: pr1SourceSha,
      name: 'unit-tests',
      status: 'completed',
      conclusion: 'success',
      startedAt: new Date(Date.now() - 75000),
      completedAt: new Date(Date.now() - 50000),
      summary: '32/32 unit tests passed in 1.4s [Automated Runner]',
      logs: 'PASS tests/metrics.test.js\nPASS tests/buffer.test.js\nTests: 32 passed, 32 total'
    },
    {
      pullRequest: pr1._id,
      commitSha: pr1SourceSha,
      name: 'lint',
      status: 'completed',
      conclusion: 'success',
      startedAt: new Date(Date.now() - 45000),
      completedAt: new Date(Date.now() - 40000),
      summary: 'ESLint passed cleanly with zero warnings [Automated Runner]',
      logs: 'eslint --ext .js,.jsx src/\n0 problems (0 errors, 0 warnings)'
    }
  ]);

  // PR2: Cache leak fix
  const pr2SourceSha = await gitService.getRefSha(ashishRepoPath, 'bugfix/cache-leak');
  const pr2Num = await Counter.getNextSequence(repo1._id, 'pull_request');

  const pr2 = await PullRequest.create({
    repository: repo1._id,
    number: pr2Num,
    title: 'Fix unbounded cache memory leak in session store',
    description: `Fixes #${issue1Num} by introducing an LRU cache eviction policy.`,
    author: sarah._id,
    sourceBranch: 'bugfix/cache-leak',
    targetBranch: 'main',
    sourceSha: pr2SourceSha,
    targetSha: pr1TargetSha,
    state: 'open',
    requestedReviewers: [ashish._id],
    labels: ['bugfix', 'critical']
  });

  // Checks on PR2
  await CheckRun.create([
    {
      pullRequest: pr2._id,
      commitSha: pr2SourceSha,
      name: 'build',
      status: 'completed',
      conclusion: 'success',
      summary: 'Build passed'
    },
    {
      pullRequest: pr2._id,
      commitSha: pr2SourceSha,
      name: 'unit-tests',
      status: 'in_progress',
      summary: 'Executing memory leak test suite...'
    }
  ]);

  console.log('[Seed] Created PR #1 (Approved, checks passed, mergeable!) and PR #2 (Pending)');

  // 7. Create Organization Repository
  const octoRepoPath = gitService.getRepoPath('octocorp', 'microservice-core');
  if (fs.existsSync(octoRepoPath)) {
    fs.rmSync(octoRepoPath, { recursive: true, force: true });
  }

  await gitService.initRepo(octoRepoPath, {
    defaultBranch: 'main',
    initReadme: true,
    readmeTitle: 'OctoCorp Microservice Core',
    description: 'Shared microservice runtime foundation, telemetry, and gRPC clients.',
    authorName: 'OctoCorp Bot',
    authorEmail: 'bot@octocorp.local'
  });

  const repo2 = await Repository.create({
    name: 'microservice-core',
    slug: 'microservice-core',
    owner: ashish._id,
    ownerType: 'Organization',
    organization: octocorp._id,
    description: 'Shared microservice runtime foundation, telemetry, and gRPC clients.',
    visibility: 'public',
    defaultBranch: 'main',
    gitPath: octoRepoPath,
    topics: ['microservices', 'cloud', 'grpc', 'telemetry'],
    starsCount: 88,
    forksCount: 19
  });

  await RepositoryCollaborator.create([
    { repository: repo2._id, user: ashish._id, role: 'owner' },
    { repository: repo2._id, user: sarah._id, role: 'maintainer' },
    { repository: repo2._id, user: elena._id, role: 'contributor' }
  ]);

  // Branch protection for repo2
  await BranchProtectionRule.create({
    repository: repo2._id,
    pattern: 'main',
    requiredApprovalsCount: 2,
    dismissStaleReviewsOnPush: true,
    requireUpToDateBranch: true,
    requiredChecks: ['build', 'integration-tests'],
    restrictMergeToRoles: ['owner']
  });

  console.log('[Seed] Seeding completed successfully!');
  console.log('========================================================');
  console.log('Demo Credentials:');
  console.log('  Owner:        ashish / CodeSpace2026!');
  console.log('  Maintainer:   sarah  / CodeSpace2026!');
  console.log('  Contributor:  elena  / CodeSpace2026!');
  console.log('  Read-Only:    alex   / CodeSpace2026!');
  console.log('Repositories:');
  console.log('  - ashish/codespace-engine (PR #1 ready to merge!)');
  console.log('  - octocorp/microservice-core');
  console.log('========================================================');

  await disconnectDB();
};

seed().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
