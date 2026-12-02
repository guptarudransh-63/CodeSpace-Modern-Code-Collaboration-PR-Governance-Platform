const ROLES = {
  OWNER: 'owner',
  MAINTAINER: 'maintainer',
  CONTRIBUTOR: 'contributor',
  READONLY: 'readonly',
  ORG_ADMIN: 'org_admin'
};

const PR_STATES = {
  OPEN: 'open',
  DRAFT: 'draft',
  MERGED: 'merged',
  CLOSED: 'closed'
};

const REVIEW_STATES = {
  APPROVED: 'approved',
  CHANGES_REQUESTED: 'changes_requested',
  COMMENTED: 'commented',
  DISMISSED: 'dismissed'
};

const CHECK_STATUS = {
  QUEUED: 'queued',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed'
};

const CHECK_CONCLUSION = {
  SUCCESS: 'success',
  FAILURE: 'failure',
  NEUTRAL: 'neutral',
  CANCELLED: 'cancelled'
};

const ISSUE_STATES = {
  OPEN: 'open',
  CLOSED: 'closed'
};

const NOTIFICATION_TYPES = {
  PR_CREATED: 'pr_created',
  REVIEW_REQUESTED: 'review_requested',
  REVIEW_SUBMITTED: 'review_submitted',
  CHANGES_REQUESTED: 'changes_requested',
  PR_MERGED: 'pr_merged',
  PR_MERGEABLE: 'pr_mergeable',
  CHECK_FAILED: 'check_failed',
  CHECK_PASSED: 'check_passed',
  ISSUE_ASSIGNED: 'issue_assigned',
  ISSUE_MENTIONED: 'issue_mentioned',
  ISSUE_CLOSED: 'issue_closed',
  COMMENT_ADDED: 'comment_added'
};

const MERGE_METHODS = {
  MERGE_COMMIT: 'merge_commit',
  SQUASH: 'squash',
  REBASE: 'rebase'
};

module.exports = {
  ROLES,
  PR_STATES,
  REVIEW_STATES,
  CHECK_STATUS,
  CHECK_CONCLUSION,
  ISSUE_STATES,
  NOTIFICATION_TYPES,
  MERGE_METHODS
};
