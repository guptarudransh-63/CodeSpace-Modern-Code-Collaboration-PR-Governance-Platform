# CodeSpace Architecture & System Design

CodeSpace is a production-grade code collaboration platform built with Node.js, Express, MongoDB, Git CLI, and React 18. Its architectural centerpiece is a **deterministic Pull Request Governance Engine** providing policy-enforced code review workflows, automated CI gates, race-condition safe branch merges, and auditable event tracking.

---

## 1. High-Level Architecture

CodeSpace operates as a decoupled client-server architecture with dual persistence layers: MongoDB for relational metadata and business entities, and native bare Git repositories on disk for revision control, blobs, trees, commits, and diffs.

```mermaid
graph TD
    User([Developer / Browser]) -->|HTTPS / WSS| WebClient[React 18 + Vite Frontend]
    WebClient -->|REST API / Cookies| ExpressApp[Express.js API Server]
    WebClient -->|Socket.IO Events| SocketServer[Socket.IO Realtime Gateway]
    
    subgraph Core Platform Services
        ExpressApp --> AuthMiddleware[JWT Auth & RBAC]
        AuthMiddleware --> Governance[PR Governance Engine]
        Governance --> MergeEngine[Safe Merge Service + Mutex]
        MergeEngine --> GitService[Git CLI Service - Safe execFile]
        Governance --> CheckRunner[Check Runner Service]
        ExpressApp --> NotifService[Notification & Audit Service]
    end

    subgraph Data Stores
        Governance --> MongoDB[(MongoDB 7.x Database)]
        GitService --> GitStorage[Bare Git Repositories /data/git-storage/]
        NotifService --> SocketServer
    end
```

---

## 2. Dual-Storage Strategy

CodeSpace isolates revision control operations from relational metadata:

| Concern | Primary Store | Rationale |
| :--- | :--- | :--- |
| **Commit history, trees, blobs, diffs** | Native Git Bare Repositories (`server/data/git-storage/<owner>/<repo>.git`) | High performance, standards compliance with Git tooling, zero impedance mismatch with Git algorithms. |
| **Users, Organizations, Permissions** | MongoDB (`users`, `organizations`, `orgmemberships`) | Fast role lookups, session management, membership scopes. |
| **Issues, PRs, Comments, Reviews** | MongoDB (`issues`, `pullrequests`, `pullrequestreviews`, `reviewcomments`) | Rich queries, pagination, full-text search, thread indexing. |
| **Governance Policies & Status** | MongoDB (`branchprotectionrules`, `checkruns`, `mergerecords`, `auditlogs`) | High-frequency policy evaluation, multi-attribute indexing, audit immutability. |

---

## 3. Pull Request Governance Engine

The Governance Engine (`server/src/services/governanceEngine.js`) enforces pull request review and merge policies across branches. When an author or maintainer requests to merge a pull request, the engine evaluates 10 sequential assertions.

### Merge Eligibility Evaluation Flow

```mermaid
flowchart TD
    Start[PR Merge Requested] --> RuleCheck{Branch Protected?}
    
    RuleCheck -- No --> SimpleMerge[Allow Merge If Clean & Open]
    RuleCheck -- Yes --> Evaluate[Run 10 Governance Assertions]
    
    subgraph Assertions
        Evaluate --> A1[1. PR State is OPEN & Not Draft]
        A1 --> A2[2. Base & Head Branches Exist in Git]
        A2 --> A3[3. User Has Write / Admin Permissions]
        A3 --> A4[4. Approval Count >= Required Approvals]
        A4 --> A5[5. Zero Outstanding Changes-Requested Reviews]
        A5 --> A6[6. Stale Approvals Check vs Head SHA]
        A6 --> A7[7. All Required CI Checks = Success on Head SHA]
        A7 --> A8[8. Branch Up-to-Date with Base Branch]
        A8 --> A9[9. No Git Merge Conflicts - git merge-tree]
        A9 --> A10[10. Signed Commits / Linear History Verification]
    end
    
    A10 --> FinalDecision{All Passed?}
    FinalDecision -- Yes --> MergeApproved[Merge Permitted]
    FinalDecision -- No --> MergeBlocked[Merge Blocked: List Blocking Reasons]
    MergeBlocked --> OverrideCheck{User is Admin & Allow Override?}
    OverrideCheck -- Yes --> MergeApprovedWithAudit[Merge Allowed with AUDIT_LOG Admin Override]
    OverrideCheck -- No --> BlockedResponse[Return HTTP 422 with Detailed Checklist]
```

### Governance Rules Breakdown

1. **State Assertion**: The PR must be in `open` state and cannot be marked as `draft`.
2. **Branch Existence**: Both `baseBranch` and `headBranch` must resolve to real Git refs.
3. **RBAC Authorization**: Merging requires `write` or `admin` role, or repository ownership.
4. **Required Approvals**: Enforces a minimum approval count (`requiredApprovingReviewCount`, default `1` to `6`). Self-reviews by PR authors are strictly disallowed.
5. **Changes Requested**: Any review with state `CHANGES_REQUESTED` blocks merging until re-reviewed or explicitly dismissed by an administrator.
6. **Stale Review Invalidation**: When `dismissStaleReviewsOnPush: true`, any approval given on a previous commit SHA is marked stale when new commits are pushed to the head branch.
7. **Automated Status Checks**: Enforces that all checks listed in `requiredStatusChecks` have a status of `completed` and conclusion of `success` on the current PR `headSha`.
8. **Up-to-Date Branch**: If `requireUpToDateBranch: true`, the head branch must be rebased or merged with the latest commit on the base branch.
9. **Conflict Detection**: Non-destructive conflict testing via `git merge-tree <base_sha> <head_sha>`.
10. **Admin Bypass Auditing**: Admins can override branch protection rules only if `enforceAdmins: false`. Any bypass generates a tamper-evident entry in the `AuditLog` collection.

---

## 4. Race Condition & Concurrency Defense

In collaborative environments, multiple users or automated runners might attempt to merge pull requests or push commits simultaneously. CodeSpace implements a 4-tier concurrency defense:

```mermaid
sequenceDiagram
    autonumber
    actor DevA as Developer A
    actor DevB as Developer B
    participant API as Express API
    participant Mutex as In-Memory Mutex Lock
    participant Git as Git Bare Repository
    participant DB as MongoDB Transaction

    DevA->>API: POST /api/v1/pulls/1/merge
    DevB->>API: POST /api/v1/pulls/2/merge (targeting same base)
    
    API->>Mutex: acquireLock(repoId + ":" + baseBranch)
    Note over Mutex: Dev A acquires lock
    
    API->>Git: Re-verify base commit SHA & head commit SHA
    API->>Git: git merge-tree (test clean merge)
    API->>Git: git commit-tree / git update-ref (atomic ref update)
    API->>DB: Atomic update PR state to 'merged' & write MergeRecord
    
    API->>Mutex: releaseLock(repoId + ":" + baseBranch)
    Note over Mutex: Dev B acquires lock
    
    API->>Git: Re-verify base commit SHA
    Note over Git: Base commit SHA has advanced!
    API->>Mutex: releaseLock
    API-->>DevB: HTTP 409 Conflict: Branch must be updated before merge
```

### Defensive Strategies
- **In-Process Mutex Locks**: Scoped per repository and target base branch (`repoId:baseBranch`), preventing interleaved merge commands.
- **Pre-Merge Re-Evaluation**: Rules and conflict statuses are checked immediately before the Git merge operation, not just when the page loads.
- **Git `update-ref` Atomic Verification**: Base branch refs are updated using Git's built-in atomic ref validation (`git update-ref refs/heads/<base> <new_sha> <old_sha>`). If the base branch has advanced, Git rejects the reference update.
- **MongoDB Atomic State Transitions**: PR merge status updates use atomic `$set` conditions (`{ _id: prId, state: 'open' }`), preventing duplicate merge records.

---

## 5. Security & Safe Git Execution

Direct command execution with user inputs poses command injection vulnerabilities. CodeSpace protects the system with defensive abstractions:

```mermaid
flowchart LR
    Input[User Input: Branch, Path, SHA] --> Sanitize[Regex Validation & Path Sanitizer]
    Sanitize --> SafeArray[Argument Array Construction]
    SafeArray --> ExecFile[child_process.execFile - No Shell]
    ExecFile --> GitEngine[(Git Bare Binary)]
```

1. **`shell: false` Execution**: All Git operations invoke `child_process.execFile('git', args, { cwd, shell: false })`, ensuring input parameters are passed as distinct argv strings and never interpreted by `/bin/sh`.
2. **Directory Traversal Protection**: File paths are normalized and verified against directory traversal (`path.normalize` and prevention of `..` segments).
3. **Branch Name Sanitization**: Branch and tag names are validated against Git reference naming rules via `git check-ref-format --normalize`.
4. **Cookie-Based JWT Storage**: Authentication tokens are stored in `HttpOnly`, `SameSite=Lax` cookies, neutralizing XSS credential theft.

---

## 6. Real-Time Event Architecture

CodeSpace uses Socket.IO to broadcast events instantly to connected clients:

- **User Channels (`user:<userId>`)**: Real-time push notifications for review assignments, mentions, and CI check failures.
- **Repository Channels (`repo:<repoId>`)**: Live commit pushes, new PR creations, and branch updates.
- **Pull Request Channels (`pr:<prId>`)**: Real-time review comments, status check progress, and merge completions.

---

## 7. Database Entity Relationship Model

```mermaid
erDiagram
    User ||--o{ Organization : "creates"
    User ||--o{ OrgMembership : "belongs to"
    Organization ||--o{ OrgMembership : "has members"
    
    User ||--o{ Repository : "owns"
    Organization ||--o{ Repository : "owns"
    Repository ||--o{ RepositoryCollaborator : "grants access"
    
    Repository ||--o{ BranchProtectionRule : "protects"
    Repository ||--o{ Issue : "contains"
    Repository ||--o{ PullRequest : "contains"
    
    PullRequest ||--o{ PullRequestReview : "reviewed by"
    PullRequest ||--o{ ReviewComment : "has comments"
    PullRequest ||--o{ CheckRun : "gated by"
    PullRequest ||--o| MergeRecord : "merged with"
    
    User ||--o{ Notification : "receives"
    Repository ||--o{ AuditLog : "audits"
    Repository ||--o{ ActivityEvent : "tracks"
```

---

## 8. Automated CI Check Simulation

To simulate real-world CI/CD pipelines (e.g. GitHub Actions), CodeSpace includes an asynchronous `checkRunnerService`:
- On PR creation or head branch push, a suite of automated checks is registered (`build`, `test`, `lint`, `security-scan`).
- Check runs transition through states: `queued` → `in_progress` → `completed` with conclusions (`success` / `failure`).
- Check output and logs are streamed and persisted in MongoDB, triggering Socket.IO updates to update the PR Merge Eligibility checklist live.

---

## 9. Conclusion

CodeSpace combines strict software engineering standards, defense-in-depth security, and real Git bare repository integration to offer a developer experience identical to leading enterprise platforms.
