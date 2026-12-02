# CodeSpace — Modern Code Collaboration & PR Governance Platform

CodeSpace is a production-grade, full-stack GitHub-inspired code collaboration platform. Developers can create repositories, browse source code trees, explore commit histories, manage issues, submit pull requests, conduct side-by-side code reviews, configure automated status checks, and enforce branch protection policies.

Its signature feature is an enterprise-grade **Pull Request Governance Engine** that enforces required approvals, automated status checks, stale review invalidation, branch up-to-date requirements, and merge conflict resolution with atomic concurrency locks.

---

## 🌟 Key Features

### 🛡️ Pull Request Governance Engine
- **Configurable Branch Protection Rules**: Protect `main`, `master`, or branch patterns (`release/*`) with customizable constraints.
- **Required Approvals**: Enforce between 1 and 6 approving reviews before merge. Authors are prevented from approving their own PRs.
- **Review Dismissal & Stale Review Invalidation**: Automatically dismiss previous approvals when new commits are pushed to the head branch.
- **Automated Status Checks**: Enforce CI pipelines (`build`, `test`, `lint`, `security-scan`) with real-time log viewers and pass/fail gates.
- **Branch Up-to-Date Enforcement**: Require pull request head branches to be rebased or synced with the latest base branch commits.
- **Git Merge Conflict Detection**: Non-destructive three-way merge simulation using `git merge-tree`.
- **Atomic Concurrency Protection**: Per-branch mutex locks and Git atomic reference validation (`git update-ref`) preventing race condition merges.
- **Tamper-Evident Audit Logging**: Administrative bypasses and rule overrides are permanently recorded in the immutable audit log.

### 💻 Real Git-Backed Storage
- Real bare Git repositories on disk (`server/data/git-storage/`).
- Safe Git CLI interactions via `child_process.execFile` with `shell: false` argument arrays preventing shell injection.
- Branch management, commit history browsing, tree/blob browsing, and in-browser file editing with direct commits.
- Rich unified and side-by-side diff viewers with line-by-line review comments.

### 👥 Collaboration & Permissions
- **Organizations & Teams**: Multi-tenant organizations with member rosters and roles (`owner`, `admin`, `member`).
- **Repository Access Control**: Granular roles (`read`, `write`, `admin`) per repository.
- **Issues & Pull Requests**: Full conversation timeline, labels, state toggling (open/closed/merged), and real-time Socket.IO sync.
- **Notifications & Activity Stream**: Instant notifications for review requests, mentions, and CI check status.

---

## 🚀 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide Icons, Recharts, Socket.IO Client, Axios |
| **Backend** | Node.js, Express.js, MongoDB 7.x, Mongoose, Socket.IO, JWT HttpOnly Cookies, Zod |
| **Git Engine** | Git CLI v2.x via safe `execFile` argument execution |
| **API Docs** | OpenAPI 3.0 (Swagger UI) at `/api/docs` |
| **Testing** | Jest, Supertest, In-memory/Test MongoDB |

---

## ⚡ Quickstart Guide

### 1. Prerequisites
- **Node.js** v18+ and **npm**
- **Git** CLI installed (`git --version`)
- **MongoDB** running locally on default port `27017`

### 2. Installation

Clone the repository and install all dependencies:

```bash
# Install root, server, and client dependencies
npm run install:all
```

Or install individually:
```bash
cd server && npm install
cd ../client && npm install
```

### 3. Environment Configuration

Copy the example environment files:

```bash
# Server environment
cp server/.env.example server/.env

# Client environment
cp client/.env.example client/.env
```

### 4. Seed Demo Data

Run the database and Git storage seeder:

```bash
npm run seed
```

This creates demo users, organizations, Git repositories, branches, commits, PRs, issues, and branch protection rules.

### 5. Start the Application

Start both the backend server and frontend development server concurrently:

```bash
npm run dev
```

- **Frontend App**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:5000/api/v1](http://localhost:5000/api/v1)
- **Swagger API Docs**: [http://localhost:5000/api/docs](http://localhost:5000/api/docs)

---

## 🔑 Demo Accounts

All demo accounts share the password: **`CodeSpace2026!`**

| Username | Role | Primary Responsibility |
| :--- | :--- | :--- |
| **`ashish`** | Admin / Tech Lead | Repository owner (`ashish/codespace-engine`), Org owner (`octocorp`) |
| **`sarah`** | Senior Staff Reviewer | Reviewer & collaborator on core repositories |
| **`elena`** | Security Engineer | Auditor & reviewer for security policies |
| **`alex`** | Contributor | Author of pending pull requests and feature branches |

*Quick login buttons are available directly on the login page for instant 1-click switching.*

---

## 🧪 Automated Testing

CodeSpace features an automated test suite verifying auth, git operations, issues, PR lifecycle, governance evaluation, and race-condition merge concurrency:

```bash
# Run all automated tests
npm test
```

### Test Suites Included:
- `auth.test.js` — User registration, password hashing, JWT HttpOnly cookies, session verification.
- `git.test.js` — Repository initialization, branch creation, tree/blob retrieval, diff generation, file commits.
- `issues.test.js` — Issue lifecycle, commenting, closing, and reopen flows.
- `pullRequests.test.js` — PR creation, diff calculation, reviews, comments.
- `governance.test.js` — Branch protection rule evaluation, required approvals, CI checks, stale review invalidation.
- `merge.test.js` — Merge eligibility checks, merge execution, merge records, audit log generation.
- `concurrency.test.js` — Parallel merge race condition handling, mutex locking, and atomic ref updates.

---

## 📖 API Documentation

Interactive OpenAPI 3.0 documentation is built-in and accessible at:
- Swagger UI: [http://localhost:5000/api/docs](http://localhost:5000/api/docs)
- OpenAPI Specification: `server/src/docs/swagger.json`

---

## 🏗️ Architecture & Governance Deep Dive

For detailed technical design documents, database schema diagrams, Git execution flowcharts, and race-condition defense mechanisms, see [ARCHITECTURE.md](file:///Users/ashishgupta/Desktop/github%20clone/ARCHITECTURE.md).

---

## 📄 License

MIT © 2026 CodeSpace Inc.
