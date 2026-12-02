const {
  PullRequest,
  PullRequestReview,
  ReviewComment,
  Repository,
  Counter,
  ActivityEvent,
  User,
  AuditLog
} = require('../models');
const gitService = require('../services/gitService');
const governanceEngine = require('../services/governanceEngine');
const mergeService = require('../services/mergeService');
const checkRunnerService = require('../services/checkRunnerService');
const notificationService = require('../services/notificationService');

const getPullRequests = async (req, res, next) => {
  try {
    const { state = 'open', author, search } = req.query;
    const query = { repository: req.repository._id };

    if (state && state !== 'all') {
      query.state = state;
    }

    if (author) {
      const authorUser = await User.findOne({ username: author.toLowerCase() });
      if (authorUser) query.author = authorUser._id;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const prs = await PullRequest.find(query)
      .populate('author', 'username name avatar')
      .populate('requestedReviewers', 'username name avatar')
      .populate('mergeMetadata.mergedBy', 'username name avatar')
      .sort({ createdAt: -1 });

    const openCount = await PullRequest.countDocuments({ repository: req.repository._id, state: 'open' });
    const closedCount = await PullRequest.countDocuments({ repository: req.repository._id, state: { $in: ['closed', 'merged'] } });

    return res.status(200).json({
      success: true,
      openCount,
      closedCount,
      pullRequests: prs
    });
  } catch (error) {
    next(error);
  }
};

const createPullRequest = async (req, res, next) => {
  try {
    const {
      title,
      description,
      sourceBranch,
      targetBranch = req.repository.defaultBranch,
      isDraft = false,
      requestedReviewers = [],
      labels = [],
      milestone
    } = req.body;

    if (!title || !sourceBranch || !targetBranch) {
      return res.status(400).json({
        success: false,
        message: 'Title, sourceBranch, and targetBranch are required'
      });
    }

    if (sourceBranch === targetBranch) {
      return res.status(400).json({
        success: false,
        message: 'Source branch and target branch cannot be the same'
      });
    }

    const repoPath = req.repository.gitPath;

    // Verify branches exist in Git
    const sourceSha = await gitService.getRefSha(repoPath, sourceBranch);
    const targetSha = await gitService.getRefSha(repoPath, targetBranch);

    if (!sourceSha) {
      return res.status(400).json({
        success: false,
        message: `Source branch "${sourceBranch}" does not exist in repository`
      });
    }
    if (!targetSha) {
      return res.status(400).json({
        success: false,
        message: `Target branch "${targetBranch}" does not exist in repository`
      });
    }

    // Atomic PR numbering
    const prNumber = await Counter.getNextSequence(req.repository._id, 'pull_request');

    // Resolve reviewer IDs
    const reviewerIds = [];
    for (const r of requestedReviewers) {
      if (typeof r === 'string' && r.length < 24) {
        const u = await User.findOne({ username: r.toLowerCase() });
        if (u) reviewerIds.push(u._id);
      } else {
        reviewerIds.push(r);
      }
    }

    const pr = await PullRequest.create({
      repository: req.repository._id,
      number: prNumber,
      title,
      description: description || '',
      author: req.user._id,
      sourceBranch,
      targetBranch,
      sourceSha,
      targetSha,
      isDraft,
      state: isDraft ? 'draft' : 'open',
      requestedReviewers: reviewerIds,
      labels,
      milestone: milestone || '',
      timeline: [
        {
          actor: req.user._id,
          type: 'created',
          metadata: { title, sourceBranch, targetBranch, sourceSha }
        }
      ]
    });

    // Record activity
    await ActivityEvent.create({
      repository: req.repository._id,
      actor: req.user._id,
      eventType: 'created',
      entityType: 'pull_request',
      entityId: pr._id,
      metadata: { prNumber, title, sourceBranch, targetBranch }
    });

    // Notify requested reviewers
    for (const revId of reviewerIds) {
      if (revId.toString() !== req.user._id.toString()) {
        await notificationService.createNotification({
          recipient: revId,
          sender: req.user._id,
          type: 'review_requested',
          repository: req.repository._id,
          entityType: 'pull_request',
          entityId: pr._id,
          title: `Review Requested: #${prNumber}`,
          message: `${req.user.username} requested your review on "${title}"`
        });
      }
    }

    // Trigger initial automated CI check runs
    await checkRunnerService.triggerChecksForPR(pr, ['build', 'unit-tests', 'lint'], { simulated: true });

    const populated = await PullRequest.findById(pr._id)
      .populate('author', 'username name avatar')
      .populate('requestedReviewers', 'username name avatar');

    return res.status(201).json({
      success: true,
      message: 'Pull request created successfully',
      pullRequest: populated
    });
  } catch (error) {
    next(error);
  }
};

const getPullRequestDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    let pr = null;

    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      pr = await PullRequest.findById(id);
    } else if (req.repository) {
      pr = await PullRequest.findOne({ repository: req.repository._id, number: parseInt(id, 10) });
    }

    if (!pr) {
      return res.status(404).json({ success: false, message: 'Pull request not found' });
    }

    // Fetch commits between target and source
    const repo = await Repository.findById(pr.repository);
    let commits = [];
    try {
      const comp = await gitService.compareBranches(repo.gitPath, pr.targetBranch, pr.sourceBranch);
      commits = comp.commits || [];
    } catch (e) {
      // ignore
    }

    // Populate PR details
    await pr.populate([
      { path: 'author', select: 'username name avatar' },
      { path: 'requestedReviewers', select: 'username name avatar' },
      { path: 'mergeMetadata.mergedBy', select: 'username name avatar' },
      { path: 'comments.author', select: 'username name avatar' },
      { path: 'timeline.actor', select: 'username name avatar' }
    ]);

    // Fetch reviews
    const reviews = await PullRequestReview.find({ pullRequest: pr._id })
      .populate('reviewer', 'username name avatar')
      .sort({ createdAt: -1 });

    // Fetch inline comments
    const inlineComments = await ReviewComment.find({ pullRequest: pr._id })
      .populate('author', 'username name avatar')
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      pullRequest: pr,
      commits,
      reviews,
      inlineComments
    });
  } catch (error) {
    next(error);
  }
};

const updatePullRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, state, isDraft, requestedReviewers, labels, milestone } = req.body;

    const pr = await PullRequest.findById(id);
    if (!pr) return res.status(404).json({ success: false, message: 'Pull request not found' });

    if (title) pr.title = title;
    if (description !== undefined) pr.description = description;
    if (labels) pr.labels = labels;
    if (milestone !== undefined) pr.milestone = milestone;

    if (isDraft !== undefined) {
      pr.isDraft = isDraft;
      if (!isDraft && pr.state === 'draft') {
        pr.state = 'open';
        pr.timeline.push({
          actor: req.user._id,
          type: 'draft_converted',
          metadata: {}
        });
      }
    }

    if (requestedReviewers) {
      const reviewerIds = [];
      for (const r of requestedReviewers) {
        if (typeof r === 'string' && r.length < 24) {
          const u = await User.findOne({ username: r.toLowerCase() });
          if (u) reviewerIds.push(u._id);
        } else {
          reviewerIds.push(r);
        }
      }
      pr.requestedReviewers = reviewerIds;
    }

    if (state && state !== pr.state) {
      if (pr.state === 'merged') {
        return res.status(400).json({ success: false, message: 'Cannot modify state of merged pull request' });
      }

      pr.state = state;
      if (state === 'closed') {
        pr.closedAt = new Date();
        pr.closedBy = req.user._id;
        pr.timeline.push({
          actor: req.user._id,
          type: 'closed',
          metadata: {}
        });
      } else if (state === 'open') {
        pr.closedAt = null;
        pr.closedBy = null;
        pr.timeline.push({
          actor: req.user._id,
          type: 'reopened',
          metadata: {}
        });
      }
    }

    await pr.save();

    await pr.populate([
      { path: 'author', select: 'username name avatar' },
      { path: 'requestedReviewers', select: 'username name avatar' },
      { path: 'comments.author', select: 'username name avatar' },
      { path: 'timeline.actor', select: 'username name avatar' }
    ]);

    return res.status(200).json({
      success: true,
      message: 'Pull request updated successfully',
      pullRequest: pr
    });
  } catch (error) {
    next(error);
  }
};

const getPullRequestDiff = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pr = await PullRequest.findById(id);
    if (!pr) return res.status(404).json({ success: false, message: 'Pull request not found' });

    const repo = await Repository.findById(pr.repository);
    const diff = await gitService.getDiff(repo.gitPath, pr.targetBranch, pr.sourceBranch);

    return res.status(200).json({
      success: true,
      ...diff
    });
  } catch (error) {
    next(error);
  }
};

const submitReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { state, summary = '' } = req.body;

    if (!['approved', 'changes_requested', 'commented'].includes(state)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review state. Must be approved, changes_requested, or commented'
      });
    }

    const pr = await PullRequest.findById(id);
    if (!pr) return res.status(404).json({ success: false, message: 'Pull request not found' });

    // Review requirements: Author cannot approve their own pull request
    if (state === 'approved' && pr.author.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Authors cannot approve their own pull requests'
      });
    }

    const repo = await Repository.findById(pr.repository);
    const currentSourceSha = await gitService.getRefSha(repo.gitPath, pr.sourceBranch);

    const review = await PullRequestReview.create({
      pullRequest: pr._id,
      reviewer: req.user._id,
      state,
      commitSha: currentSourceSha || pr.sourceSha,
      summary
    });

    pr.timeline.push({
      actor: req.user._id,
      type: 'review_submitted',
      metadata: { reviewId: review._id, state, summary }
    });

    await pr.save();

    // Notify author
    if (pr.author.toString() !== req.user._id.toString()) {
      const type = state === 'changes_requested' ? 'changes_requested' : 'review_submitted';
      await notificationService.createNotification({
        recipient: pr.author,
        sender: req.user._id,
        type,
        repository: repo._id,
        entityType: 'pull_request',
        entityId: pr._id,
        title: state === 'approved' ? 'PR Approved' : (state === 'changes_requested' ? 'Changes Requested' : 'PR Reviewed'),
        message: `${req.user.username} submitted review (${state}) on "${pr.title}"`
      });
    }

    const populatedReview = await PullRequestReview.findById(review._id)
      .populate('reviewer', 'username name avatar');

    return res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      review: populatedReview
    });
  } catch (error) {
    next(error);
  }
};

const addPullRequestComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { body, filePath, line, side = 'RIGHT', commitSha } = req.body;

    if (!body || !body.trim()) {
      return res.status(400).json({ success: false, message: 'Comment body cannot be empty' });
    }

    const pr = await PullRequest.findById(id);
    if (!pr) return res.status(404).json({ success: false, message: 'Pull request not found' });

    // If line-level inline comment
    if (filePath && line !== undefined) {
      const repo = await Repository.findById(pr.repository);
      const sha = commitSha || pr.sourceSha || await gitService.getRefSha(repo.gitPath, pr.sourceBranch);

      const reviewComment = await ReviewComment.create({
        pullRequest: pr._id,
        author: req.user._id,
        filePath,
        line: parseInt(line, 10),
        side,
        commitSha: sha,
        body: body.trim()
      });

      const populated = await ReviewComment.findById(reviewComment._id)
        .populate('author', 'username name avatar');

      return res.status(201).json({
        success: true,
        message: 'Inline review comment added',
        inlineComment: populated
      });
    }

    // General conversation comment
    pr.comments.push({
      author: req.user._id,
      body: body.trim()
    });

    await pr.save();
    await pr.populate('comments.author', 'username name avatar');
    const newComment = pr.comments[pr.comments.length - 1];

    return res.status(201).json({
      success: true,
      message: 'Comment added',
      comment: newComment
    });
  } catch (error) {
    next(error);
  }
};

const resolveReviewComment = async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const comment = await ReviewComment.findById(commentId);
    if (!comment) return res.status(404).json({ success: false, message: 'Review comment not found' });

    comment.isResolved = !comment.isResolved;
    comment.resolvedBy = comment.isResolved ? req.user._id : null;
    await comment.save();

    return res.status(200).json({
      success: true,
      message: `Comment ${comment.isResolved ? 'resolved' : 'unresolved'}`,
      comment
    });
  } catch (error) {
    next(error);
  }
};

const dismissReview = async (req, res, next) => {
  try {
    const { reviewId } = req.params;
    const { reason = 'Dismissed by maintainer' } = req.body;

    const review = await PullRequestReview.findById(reviewId);
    if (!review) return res.status(404).json({ success: false, message: 'Review not found' });

    review.isDismissed = true;
    review.dismissedBy = req.user._id;
    review.dismissedReason = reason;
    await review.save();

    await AuditLog.create({
      actor: req.user._id,
      action: 'REVIEW_DISMISSED',
      entityType: 'PullRequestReview',
      entityId: review._id,
      details: { reason, previousState: review.state }
    });

    return res.status(200).json({
      success: true,
      message: 'Review dismissed',
      review
    });
  } catch (error) {
    next(error);
  }
};

const getMergeEligibility = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pr = await PullRequest.findById(id);
    if (!pr) return res.status(404).json({ success: false, message: 'Pull request not found' });

    const repo = await Repository.findById(pr.repository);
    const eligibility = await governanceEngine.evaluateMergeEligibility(pr, repo, req.user);

    return res.status(200).json({
      success: true,
      eligibility
    });
  } catch (error) {
    next(error);
  }
};

const mergePullRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { mergeMethod = 'merge_commit', commitMessage, adminOverride, adminOverrideReason } = req.body;

    const pr = await PullRequest.findById(id);
    if (!pr) return res.status(404).json({ success: false, message: 'Pull request not found' });

    const repo = await Repository.findById(pr.repository);

    const result = await mergeService.mergePullRequest(pr, repo, req.user, {
      mergeMethod,
      commitMessage,
      adminOverride: !!adminOverride,
      adminOverrideReason
    });

    return res.status(200).json({
      success: true,
      message: `Pull request #${pr.number} merged successfully into ${pr.targetBranch}`,
      ...result
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  getPullRequests,
  createPullRequest,
  getPullRequestDetail,
  updatePullRequest,
  getPullRequestDiff,
  submitReview,
  addPullRequestComment,
  resolveReviewComment,
  dismissReview,
  getMergeEligibility,
  mergePullRequest
};
