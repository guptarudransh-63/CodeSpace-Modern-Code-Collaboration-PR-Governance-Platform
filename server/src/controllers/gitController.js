const gitService = require('../services/gitService');
const governanceEngine = require('../services/governanceEngine');
const { ActivityEvent } = require('../models');

const getBranches = async (req, res, next) => {
  try {
    const branches = await gitService.listBranches(req.repository.gitPath);
    return res.status(200).json({
      success: true,
      defaultBranch: req.repository.defaultBranch,
      branches
    });
  } catch (error) {
    next(error);
  }
};

const createBranch = async (req, res, next) => {
  try {
    const { branchName, fromRef = req.repository.defaultBranch } = req.body;
    if (!branchName) {
      return res.status(400).json({ success: false, message: 'Branch name is required' });
    }

    const branch = await gitService.createBranch(req.repository.gitPath, branchName, fromRef);

    await ActivityEvent.create({
      repository: req.repository._id,
      actor: req.user._id,
      eventType: 'created',
      entityType: 'branch',
      entityId: req.repository._id,
      metadata: { branchName, fromRef }
    });

    return res.status(201).json({
      success: true,
      message: `Branch "${branchName}" created successfully`,
      branch
    });
  } catch (error) {
    next(error);
  }
};

const deleteBranch = async (req, res, next) => {
  try {
    const { branch } = req.params;

    if (branch === req.repository.defaultBranch) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete the default branch'
      });
    }

    // Check if branch is protected
    const rule = await governanceEngine.getMatchingProtectionRule(req.repository._id, branch);
    if (rule && rule.preventDeletion) {
      return res.status(403).json({
        success: false,
        message: `Branch "${branch}" is protected against deletion by branch protection policy`
      });
    }

    await gitService.deleteBranch(req.repository.gitPath, branch);

    return res.status(200).json({
      success: true,
      message: `Branch "${branch}" was deleted`
    });
  } catch (error) {
    next(error);
  }
};

const getCommits = async (req, res, next) => {
  try {
    const { ref = req.repository.defaultBranch, page = 1, limit = 30, path } = req.query;
    const commits = await gitService.getCommitHistory(req.repository.gitPath, {
      ref,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      path
    });

    return res.status(200).json({
      success: true,
      page: parseInt(page, 10),
      commits
    });
  } catch (error) {
    next(error);
  }
};

const getCommitDetail = async (req, res, next) => {
  try {
    const { sha } = req.params;
    const commit = await gitService.getCommitDetail(req.repository.gitPath, sha);
    return res.status(200).json({
      success: true,
      commit
    });
  } catch (error) {
    next(error);
  }
};

const getTree = async (req, res, next) => {
  try {
    const { ref = req.repository.defaultBranch, path = '' } = req.query;
    const tree = await gitService.getTree(req.repository.gitPath, ref, path);
    return res.status(200).json({
      success: true,
      ref,
      path,
      tree
    });
  } catch (error) {
    next(error);
  }
};

const getBlob = async (req, res, next) => {
  try {
    const { ref = req.repository.defaultBranch, path } = req.query;
    if (!path) {
      return res.status(400).json({ success: false, message: 'File path is required' });
    }

    const blob = await gitService.getBlob(req.repository.gitPath, ref, path);
    return res.status(200).json({
      success: true,
      ref,
      blob
    });
  } catch (error) {
    next(error);
  }
};

const getDiff = async (req, res, next) => {
  try {
    const { base = req.repository.defaultBranch, head } = req.query;
    if (!head) {
      return res.status(400).json({ success: false, message: 'Head ref is required for diff' });
    }

    const diff = await gitService.getDiff(req.repository.gitPath, base, head);
    return res.status(200).json({
      success: true,
      base,
      head,
      diff
    });
  } catch (error) {
    next(error);
  }
};

const compare = async (req, res, next) => {
  try {
    const { base = req.repository.defaultBranch, head } = req.query;
    if (!head) {
      return res.status(400).json({ success: false, message: 'Head ref is required for comparison' });
    }

    const comparison = await gitService.compareBranches(req.repository.gitPath, base, head);
    return res.status(200).json({
      success: true,
      base,
      head,
      comparison
    });
  } catch (error) {
    next(error);
  }
};

const commitFile = async (req, res, next) => {
  try {
    const { branch = req.repository.defaultBranch, filePath, content, message } = req.body;
    if (!filePath || content === undefined || !message) {
      return res.status(400).json({ success: false, message: 'filePath, content, and message are required' });
    }

    // Check branch protection against direct pushes
    const rule = await governanceEngine.getMatchingProtectionRule(req.repository._id, branch);
    if (rule && rule.preventForcePush) {
      // If branch protection restricts direct pushes or requires PR reviews
      if (rule.requiredApprovalsCount > 0) {
        return res.status(403).json({
          success: false,
          message: `Direct commits to protected branch "${branch}" are blocked by branch protection rule. Please propose changes via a Pull Request.`
        });
      }
    }

    const commitSha = await gitService.commitFile(req.repository.gitPath, {
      branch,
      filePath,
      content,
      message,
      authorName: req.user.name || req.user.username,
      authorEmail: req.user.email
    });

    return res.status(200).json({
      success: true,
      message: 'File committed successfully',
      commitSha
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBranches,
  createBranch,
  deleteBranch,
  getCommits,
  getCommitDetail,
  getTree,
  getBlob,
  getDiff,
  compare,
  commitFile
};
