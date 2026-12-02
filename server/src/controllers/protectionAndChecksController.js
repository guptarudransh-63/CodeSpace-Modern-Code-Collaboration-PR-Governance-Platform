const { BranchProtectionRule, CheckRun, PullRequest, Repository } = require('../models');
const checkRunnerService = require('../services/checkRunnerService');
const gitService = require('../services/gitService');

const getBranchProtectionRules = async (req, res, next) => {
  try {
    const rules = await BranchProtectionRule.find({ repository: req.repository._id });
    return res.status(200).json({
      success: true,
      rules
    });
  } catch (error) {
    next(error);
  }
};

const createBranchProtectionRule = async (req, res, next) => {
  try {
    const {
      pattern = 'main',
      requiredApprovalsCount = 1,
      dismissStaleReviewsOnPush = true,
      requireUpToDateBranch = true,
      requiredChecks = ['build', 'unit-tests'],
      restrictMergeToRoles = ['owner', 'maintainer'],
      preventForcePush = true,
      preventDeletion = true,
      allowAdminBypass = false
    } = req.body;

    // Check if rule already exists for this pattern
    const existing = await BranchProtectionRule.findOne({
      repository: req.repository._id,
      pattern
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Branch protection rule already exists for pattern "${pattern}"`
      });
    }

    const rule = await BranchProtectionRule.create({
      repository: req.repository._id,
      pattern,
      requiredApprovalsCount,
      dismissStaleReviewsOnPush,
      requireUpToDateBranch,
      requiredChecks,
      restrictMergeToRoles,
      preventForcePush,
      preventDeletion,
      allowAdminBypass
    });

    return res.status(201).json({
      success: true,
      message: 'Branch protection rule created',
      rule
    });
  } catch (error) {
    next(error);
  }
};

const updateBranchProtectionRule = async (req, res, next) => {
  try {
    const { id } = req.params;
    const rule = await BranchProtectionRule.findById(id);

    if (!rule) {
      return res.status(404).json({ success: false, message: 'Branch protection rule not found' });
    }

    const {
      requiredApprovalsCount,
      dismissStaleReviewsOnPush,
      requireUpToDateBranch,
      requiredChecks,
      restrictMergeToRoles,
      preventForcePush,
      preventDeletion,
      allowAdminBypass
    } = req.body;

    if (requiredApprovalsCount !== undefined) rule.requiredApprovalsCount = requiredApprovalsCount;
    if (dismissStaleReviewsOnPush !== undefined) rule.dismissStaleReviewsOnPush = dismissStaleReviewsOnPush;
    if (requireUpToDateBranch !== undefined) rule.requireUpToDateBranch = requireUpToDateBranch;
    if (requiredChecks !== undefined) rule.requiredChecks = requiredChecks;
    if (restrictMergeToRoles !== undefined) rule.restrictMergeToRoles = restrictMergeToRoles;
    if (preventForcePush !== undefined) rule.preventForcePush = preventForcePush;
    if (preventDeletion !== undefined) rule.preventDeletion = preventDeletion;
    if (allowAdminBypass !== undefined) rule.allowAdminBypass = allowAdminBypass;

    await rule.save();

    return res.status(200).json({
      success: true,
      message: 'Branch protection rule updated',
      rule
    });
  } catch (error) {
    next(error);
  }
};

const deleteBranchProtectionRule = async (req, res, next) => {
  try {
    const { id } = req.params;
    await BranchProtectionRule.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Branch protection rule deleted'
    });
  } catch (error) {
    next(error);
  }
};

const getPullRequestChecks = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pr = await PullRequest.findById(id);
    if (!pr) return res.status(404).json({ success: false, message: 'Pull request not found' });

    const repo = await Repository.findById(pr.repository);
    const commitSha = pr.sourceSha || await gitService.getRefSha(repo.gitPath, pr.sourceBranch);

    const checks = await CheckRun.find({
      pullRequest: pr._id,
      commitSha
    }).sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      commitSha,
      checks
    });
  } catch (error) {
    next(error);
  }
};

const triggerPullRequestChecks = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { checkNames, conclusion = 'success' } = req.body;

    const pr = await PullRequest.findById(id);
    if (!pr) return res.status(404).json({ success: false, message: 'Pull request not found' });

    const checks = await checkRunnerService.triggerChecksForPR(
      pr,
      checkNames || ['build', 'unit-tests', 'lint'],
      { simulated: true, forceConclusion: conclusion }
    );

    return res.status(200).json({
      success: true,
      message: 'Check runs triggered',
      checks
    });
  } catch (error) {
    next(error);
  }
};

const updateCheckRun = async (req, res, next) => {
  try {
    const { id } = req.params;
    const checkRun = await checkRunnerService.updateCheckRun(id, req.body);

    return res.status(200).json({
      success: true,
      message: 'Check run updated',
      checkRun
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBranchProtectionRules,
  createBranchProtectionRule,
  updateBranchProtectionRule,
  deleteBranchProtectionRule,
  getPullRequestChecks,
  triggerPullRequestChecks,
  updateCheckRun
};
