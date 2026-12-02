const { CheckRun, PullRequest, Repository } = require('../models');
const notificationService = require('./notificationService');

class CheckRunnerService {
  /**
   * Dispatches automated checks for a pull request's head commit.
   * Can trigger standard checks: 'build', 'unit-tests', 'lint'.
   */
  async triggerChecksForPR(pullRequest, checkNames = ['build', 'unit-tests', 'lint'], options = {}) {
    const { simulated = true, forceConclusion = 'success' } = options;
    const commitSha = pullRequest.sourceSha;
    const results = [];

    for (const name of checkNames) {
      // Create or update CheckRun
      const existing = await CheckRun.findOne({
        pullRequest: pullRequest._id,
        commitSha,
        name
      });

      let checkRun;
      if (existing) {
        existing.status = 'in_progress';
        existing.startedAt = new Date();
        existing.conclusion = null;
        existing.summary = `Executing check "${name}" for commit ${commitSha.substring(0, 7)}...`;
        checkRun = await existing.save();
      } else {
        checkRun = await CheckRun.create({
          pullRequest: pullRequest._id,
          commitSha,
          name,
          status: 'in_progress',
          startedAt: new Date(),
          summary: `Executing check "${name}" for commit ${commitSha.substring(0, 7)}...`
        });
      }

      // If simulated or immediate demo execution
      if (simulated) {
        const isSuccess = forceConclusion === 'success';
        checkRun.status = 'completed';
        checkRun.conclusion = isSuccess ? 'success' : 'failure';
        checkRun.completedAt = new Date();
        checkRun.summary = isSuccess
          ? `Check "${name}" passed successfully [Automated Demo Runner]`
          : `Check "${name}" failed with 1 assertion failure [Automated Demo Runner]`;
        checkRun.logs = isSuccess
          ? `[Codespace CI Runner]\nRunning ${name} pipeline...\nAll 14 tests completed in 1.42s.\nResult: 0 errors, 0 warnings.\nStatus: PASS.`
          : `[Codespace CI Runner]\nRunning ${name} pipeline...\nFAIL src/index.test.js\nExpected: 200, Received: 500\nStatus: FAILED.`;
        await checkRun.save();
      }

      results.push(checkRun);
    }

    // Notify author if any check failed
    const failedCheck = results.find((c) => c.conclusion === 'failure');
    if (failedCheck) {
      await notificationService.createNotification({
        recipient: pullRequest.author,
        type: 'check_failed',
        repository: pullRequest.repository,
        entityType: 'check_run',
        entityId: failedCheck._id,
        title: `Check Failed: ${failedCheck.name}`,
        message: `Check "${failedCheck.name}" failed for commit ${commitSha.substring(0, 7)} on PR #${pullRequest.number}`
      });
    }

    return results;
  }

  /**
   * Manually updates a check run (e.g. from an external CI webhook or UI test runner)
   */
  async updateCheckRun(checkRunId, data) {
    const checkRun = await CheckRun.findById(checkRunId);
    if (!checkRun) {
      throw new Error('CheckRun not found');
    }

    if (data.status) checkRun.status = data.status;
    if (data.conclusion !== undefined) checkRun.conclusion = data.conclusion;
    if (data.summary) checkRun.summary = data.summary;
    if (data.logs) checkRun.logs = data.logs;

    if (data.status === 'completed' && !checkRun.completedAt) {
      checkRun.completedAt = new Date();
    }

    await checkRun.save();
    return checkRun;
  }
}

module.exports = new CheckRunnerService();
