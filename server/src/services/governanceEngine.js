const {
  BranchProtectionRule,
  PullRequestReview,
  CheckRun,
  RepositoryCollaborator
} = require('../models');
const gitService = require('./gitService');

class GovernanceEngine {
  /**
   * Finds matching branch protection rule for a given branch name in a repository.
   * Supports exact match and wildcard (e.g. 'release/*').
   */
  async getMatchingProtectionRule(repositoryId, branchName) {
    const rules = await BranchProtectionRule.find({ repository: repositoryId });
    for (const rule of rules) {
      if (rule.pattern === branchName) {
        return rule;
      }
      if (rule.pattern.includes('*')) {
        const regexStr = '^' + rule.pattern.replace(/\*/g, '.*') + '$';
        const regex = new RegExp(regexStr);
        if (regex.test(branchName)) {
          return rule;
        }
      }
    }
    return null;
  }

  /**
   * Evaluates pull request merge eligibility across all 10 governance conditions.
   * 
   * @param {object} pullRequest - PullRequest document
   * @param {object} repository - Repository document
   * @param {object} user - User requesting merge evaluation (optional)
   * @returns {Promise<object>} Structured eligibility result
   */
  async evaluateMergeEligibility(pullRequest, repository, user = null) {
    const reasons = [];
    const repoPath = repository.gitPath;

    // 1. Pull request is open and not a draft
    if (pullRequest.state !== 'open') {
      reasons.push(`Pull request state is "${pullRequest.state}" (must be "open")`);
    }
    if (pullRequest.isDraft) {
      reasons.push('Pull request is marked as draft and cannot be merged');
    }

    // 2. Source and target branches exist in Git
    const targetBranchSha = await gitService.getRefSha(repoPath, pullRequest.targetBranch);
    const sourceBranchSha = await gitService.getRefSha(repoPath, pullRequest.sourceBranch);

    if (!targetBranchSha) {
      reasons.push(`Target branch "${pullRequest.targetBranch}" does not exist in repository`);
    }
    if (!sourceBranchSha) {
      reasons.push(`Source branch "${pullRequest.sourceBranch}" does not exist in repository`);
    }

    // Load active branch protection rule for target branch
    const rule = await this.getMatchingProtectionRule(repository._id, pullRequest.targetBranch);

    // 3. User has merge permission
    let userRole = null;
    let hasRolePermission = true;

    if (user) {
      if (repository.owner.toString() === user._id.toString()) {
        userRole = 'owner';
      } else {
        const collab = await RepositoryCollaborator.findOne({
          repository: repository._id,
          user: user._id
        });
        userRole = collab ? collab.role : 'contributor';
      }

      if (rule && rule.restrictMergeToRoles && rule.restrictMergeToRoles.length > 0) {
        if (!rule.restrictMergeToRoles.includes(userRole)) {
          hasRolePermission = false;
          reasons.push(`User role "${userRole}" is not permitted to merge into protected branch "${pullRequest.targetBranch}". Allowed: ${rule.restrictMergeToRoles.join(', ')}`);
        }
      } else {
        // Default: owner and maintainer can merge
        if (userRole !== 'owner' && userRole !== 'maintainer') {
          hasRolePermission = false;
          reasons.push(`User role "${userRole}" cannot merge pull requests. Owner or Maintainer required.`);
        }
      }
    }

    // 4. Fetch latest reviews per reviewer
    const allReviews = await PullRequestReview.find({
      pullRequest: pullRequest._id,
      isDismissed: false
    })
      .populate('reviewer', 'username name')
      .sort({ createdAt: -1 });

    // Deduplicate: latest review per reviewer
    const latestReviewsByUser = new Map();
    for (const r of allReviews) {
      const reviewerId = r.reviewer._id.toString();
      if (!latestReviewsByUser.has(reviewerId)) {
        latestReviewsByUser.set(reviewerId, r);
      }
    }

    const reviews = Array.from(latestReviewsByUser.values());

    // 5. Check blocking reviews: CHANGES_REQUESTED
    const changesRequestedReviews = reviews.filter((r) => r.state === 'changes_requested');
    if (changesRequestedReviews.length > 0) {
      const names = changesRequestedReviews.map((r) => r.reviewer.username).join(', ');
      reasons.push(`Changes have been requested by: ${names}`);
    }

    // Required approvals count from branch rule (or default 0)
    const requiredApprovals = rule ? rule.requiredApprovalsCount : 0;
    const dismissStale = rule ? rule.dismissStaleReviewsOnPush : true;

    let validApprovals = 0;
    let hasStaleApproval = false;

    for (const rev of reviews) {
      if (rev.state === 'approved') {
        // Author cannot approve own PR
        if (rev.reviewer._id.toString() === pullRequest.author.toString()) {
          continue;
        }

        // 7. Check if approval is stale
        if (dismissStale && sourceBranchSha && rev.commitSha !== sourceBranchSha) {
          hasStaleApproval = true;
          // Stale approval does not count towards required approvals
          continue;
        }

        validApprovals++;
      }
    }

    if (validApprovals < requiredApprovals) {
      reasons.push(`Requires at least ${requiredApprovals} approving review(s), but has ${validApprovals}`);
    }

    if (hasStaleApproval && dismissStale) {
      reasons.push('One or more approvals are stale because new commits were pushed to the branch');
    }

    // 6. Required checks evaluation for the source branch HEAD SHA
    const requiredCheckNames = rule ? rule.requiredChecks : [];
    const checkRuns = sourceBranchSha
      ? await CheckRun.find({
          pullRequest: pullRequest._id,
          commitSha: sourceBranchSha
        })
      : [];

    const checkResults = [];
    let allChecksPassed = true;

    for (const reqCheck of requiredCheckNames) {
      const run = checkRuns.find((c) => c.name === reqCheck);
      if (!run) {
        allChecksPassed = false;
        checkResults.push({
          name: reqCheck,
          status: 'queued',
          conclusion: null,
          passed: false
        });
        reasons.push(`Required check "${reqCheck}" has not been executed for latest commit ${sourceBranchSha?.substring(0, 7) || ''}`);
      } else if (run.status !== 'completed' || run.conclusion !== 'success') {
        allChecksPassed = false;
        checkResults.push({
          name: reqCheck,
          status: run.status,
          conclusion: run.conclusion,
          passed: false
        });
        reasons.push(`Required check "${reqCheck}" has status "${run.status}" and conclusion "${run.conclusion || 'pending'}"`);
      } else {
        checkResults.push({
          name: reqCheck,
          status: run.status,
          conclusion: run.conclusion,
          passed: true
        });
      }
    }

    // 8. Required branch to be up to date with target branch
    let isUpToDate = true;
    if (sourceBranchSha && targetBranchSha) {
      isUpToDate = await gitService.isBranchUpToDate(repoPath, pullRequest.sourceBranch, pullRequest.targetBranch);
      if (rule && rule.requireUpToDateBranch && !isUpToDate) {
        reasons.push(`Source branch "${pullRequest.sourceBranch}" is not up to date with target branch "${pullRequest.targetBranch}"`);
      }
    }

    // 10. Merge conflict detection
    let hasConflict = false;
    if (sourceBranchSha && targetBranchSha) {
      const conflictResult = await gitService.detectMergeConflict(
        repoPath,
        pullRequest.sourceBranch,
        pullRequest.targetBranch
      );
      hasConflict = conflictResult.hasConflict;
      if (hasConflict) {
        reasons.push('Merge conflict detected between source and target branches');
      }
    }

    const canMerge = reasons.length === 0;

    return {
      canMerge,
      reasons,
      requiredApprovals,
      currentApprovals: validApprovals,
      requiredChecks: requiredCheckNames,
      checkResults,
      staleApprovalStatus: hasStaleApproval,
      upToDate: isUpToDate,
      conflicts: hasConflict,
      targetBranchSha,
      sourceBranchSha,
      hasProtectionRule: !!rule,
      isAdminBypassAvailable: !!(rule && rule.allowAdminBypass && userRole === 'owner')
    };
  }
}

module.exports = new GovernanceEngine();
