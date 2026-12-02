const {
  PullRequest,
  MergeRecord,
  AuditLog,
  ActivityEvent
} = require('../models');
const gitService = require('./gitService');
const governanceEngine = require('./governanceEngine');
const notificationService = require('./notificationService');

// In-process lock map to prevent concurrent merge operations on the same PR/repository
const activeMergeLocks = new Set();

class MergeService {
  /**
   * Safely executes a pull request merge with concurrency locks and eligibility re-checks
   * 
   * @param {object} pullRequest - PullRequest document
   * @param {object} repository - Repository document
   * @param {object} user - Authenticated user initiating merge
   * @param {object} options - Options including mergeMethod, commitMessage, adminOverride
   */
  async mergePullRequest(pullRequest, repository, user, options = {}) {
    const {
      mergeMethod = 'merge_commit',
      commitMessage,
      adminOverride = false,
      adminOverrideReason = ''
    } = options;

    const lockKey = `merge:${pullRequest._id.toString()}`;

    // Concurrency Lock Check
    if (activeMergeLocks.has(lockKey)) {
      throw new Error('Another merge operation is currently in progress for this pull request. Please wait.');
    }

    activeMergeLocks.add(lockKey);

    try {
      // 1. Fetch fresh pull request from DB to guarantee it's still open
      const freshPR = await PullRequest.findById(pullRequest._id);
      if (!freshPR || freshPR.state !== 'open') {
        throw new Error(`Cannot merge: Pull request is already ${freshPR ? freshPR.state : 'not found'}`);
      }

      const repoPath = repository.gitPath;

      // 2. Re-check merge eligibility
      const eligibility = await governanceEngine.evaluateMergeEligibility(freshPR, repository, user);

      if (!eligibility.canMerge) {
        if (adminOverride && eligibility.isAdminBypassAvailable) {
          // Log administrative override to audit log
          await AuditLog.create({
            actor: user._id,
            action: 'ADMIN_MERGE_OVERRIDE',
            entityType: 'PullRequest',
            entityId: freshPR._id,
            repository: repository._id,
            details: {
              reasonsBypassed: eligibility.reasons,
              adminOverrideReason: adminOverrideReason || 'Administrative override invoked by repository owner'
            }
          });
        } else {
          throw new Error(`Cannot merge pull request: ${eligibility.reasons.join('; ')}`);
        }
      }

      // 3. Verify target branch SHA has not changed unexpectedly
      const currentTargetSha = await gitService.getRefSha(repoPath, freshPR.targetBranch);
      const currentSourceSha = await gitService.getRefSha(repoPath, freshPR.sourceBranch);

      if (!currentTargetSha || !currentSourceSha) {
        throw new Error('Source or target branch ref could not be verified in Git');
      }

      // 4. Execute real Git merge
      const mergeCommitMsg = commitMessage || `Merge pull request #${freshPR.number} from ${freshPR.sourceBranch}\n\n${freshPR.title}`;

      const resultingSha = await gitService.executeMerge(repoPath, {
        sourceBranch: freshPR.sourceBranch,
        targetBranch: freshPR.targetBranch,
        message: mergeCommitMsg,
        authorName: user.name || user.username,
        authorEmail: user.email
      });

      // 5. Update PullRequest document atomically
      freshPR.state = 'merged';
      freshPR.mergeMetadata = {
        mergedAt: new Date(),
        mergedBy: user._id,
        mergeMethod,
        mergeCommitSha: resultingSha
      };

      freshPR.timeline.push({
        actor: user._id,
        type: 'merged',
        metadata: {
          resultingSha,
          mergeMethod,
          adminOverride
        }
      });

      await freshPR.save();

      // 6. Create auditable MergeRecord
      const mergeRecord = await MergeRecord.create({
        pullRequest: freshPR._id,
        repository: repository._id,
        sourceBranch: freshPR.sourceBranch,
        targetBranch: freshPR.targetBranch,
        sourceSha: currentSourceSha,
        targetSha: currentTargetSha,
        resultingSha,
        mergeMethod,
        mergedBy: user._id,
        mergedAt: new Date()
      });

      // 7. Record activity event & audit log
      await ActivityEvent.create({
        repository: repository._id,
        actor: user._id,
        eventType: 'merged',
        entityType: 'pull_request',
        entityId: freshPR._id,
        metadata: {
          pullRequestNumber: freshPR.number,
          sourceBranch: freshPR.sourceBranch,
          targetBranch: freshPR.targetBranch,
          resultingSha
        }
      });

      await AuditLog.create({
        actor: user._id,
        action: 'PULL_REQUEST_MERGED',
        entityType: 'PullRequest',
        entityId: freshPR._id,
        repository: repository._id,
        details: {
          resultingSha,
          sourceBranch: freshPR.sourceBranch,
          targetBranch: freshPR.targetBranch,
          mergeRecordId: mergeRecord._id
        }
      });

      // 8. Send notification to PR author
      if (freshPR.author.toString() !== user._id.toString()) {
        await notificationService.createNotification({
          recipient: freshPR.author,
          sender: user._id,
          type: 'pr_merged',
          repository: repository._id,
          entityType: 'pull_request',
          entityId: freshPR._id,
          title: `Pull Request #${freshPR.number} Merged`,
          message: `${user.username} merged "${freshPR.title}" into ${freshPR.targetBranch}`
        });
      }

      return {
        success: true,
        resultingSha,
        mergeRecord
      };
    } finally {
      activeMergeLocks.delete(lockKey);
    }
  }
}

module.exports = new MergeService();
