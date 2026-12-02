const { Issue, Counter, ActivityEvent, User } = require('../models');
const notificationService = require('../services/notificationService');

const getIssues = async (req, res, next) => {
  try {
    const { state = 'open', author, assignee, label, milestone, search } = req.query;
    const query = { repository: req.repository._id };

    if (state && state !== 'all') {
      query.state = state;
    }

    if (label) {
      query.labels = label;
    }

    if (milestone) {
      query.milestone = milestone;
    }

    if (author) {
      const authorUser = await User.findOne({ username: author.toLowerCase() });
      if (authorUser) query.author = authorUser._id;
    }

    if (assignee) {
      const assigneeUser = await User.findOne({ username: assignee.toLowerCase() });
      if (assigneeUser) query.assignees = assigneeUser._id;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const issues = await Issue.find(query)
      .populate('author', 'username name avatar')
      .populate('assignees', 'username name avatar')
      .sort({ createdAt: -1 });

    const openCount = await Issue.countDocuments({ repository: req.repository._id, state: 'open' });
    const closedCount = await Issue.countDocuments({ repository: req.repository._id, state: 'closed' });

    return res.status(200).json({
      success: true,
      openCount,
      closedCount,
      issues
    });
  } catch (error) {
    next(error);
  }
};

const createIssue = async (req, res, next) => {
  try {
    const { title, description, labels = [], assignees = [], milestone } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Issue title is required' });
    }

    // Atomic issue number generation
    const issueNumber = await Counter.getNextSequence(req.repository._id, 'issue');

    // Resolve assignee user IDs if passed as usernames
    const assigneeIds = [];
    for (const item of assignees) {
      if (typeof item === 'string' && item.length < 24) {
        const u = await User.findOne({ username: item.toLowerCase() });
        if (u) assigneeIds.push(u._id);
      } else {
        assigneeIds.push(item);
      }
    }

    const issue = await Issue.create({
      repository: req.repository._id,
      number: issueNumber,
      title,
      description: description || '',
      author: req.user._id,
      labels,
      assignees: assigneeIds,
      milestone: milestone || '',
      state: 'open',
      timeline: [
        {
          actor: req.user._id,
          type: 'created',
          metadata: { title }
        }
      ]
    });

    // Record activity
    await ActivityEvent.create({
      repository: req.repository._id,
      actor: req.user._id,
      eventType: 'created',
      entityType: 'issue',
      entityId: issue._id,
      metadata: { issueNumber, title }
    });

    // Notify assignees
    for (const assigneeId of assigneeIds) {
      if (assigneeId.toString() !== req.user._id.toString()) {
        await notificationService.createNotification({
          recipient: assigneeId,
          sender: req.user._id,
          type: 'issue_assigned',
          repository: req.repository._id,
          entityType: 'issue',
          entityId: issue._id,
          title: `Assigned to Issue #${issueNumber}`,
          message: `${req.user.username} assigned you to "${title}" in ${req.repository.name}`
        });
      }
    }

    const populated = await Issue.findById(issue._id)
      .populate('author', 'username name avatar')
      .populate('assignees', 'username name avatar');

    return res.status(201).json({
      success: true,
      message: 'Issue created successfully',
      issue: populated
    });
  } catch (error) {
    next(error);
  }
};

const getIssueDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    let issue;

    // Can query by ObjectId or number if repo is known
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      issue = await Issue.findById(id);
    } else if (req.repository) {
      issue = await Issue.findOne({ repository: req.repository._id, number: parseInt(id, 10) });
    }

    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    await issue.populate([
      { path: 'author', select: 'username name avatar' },
      { path: 'assignees', select: 'username name avatar' },
      { path: 'closedBy', select: 'username name avatar' },
      { path: 'comments.author', select: 'username name avatar' },
      { path: 'timeline.actor', select: 'username name avatar' }
    ]);

    return res.status(200).json({
      success: true,
      issue
    });
  } catch (error) {
    next(error);
  }
};

const updateIssue = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, state, labels, assignees, milestone } = req.body;

    const issue = await Issue.findById(id);
    if (!issue) return res.status(404).json({ success: false, message: 'Issue not found' });

    if (title) issue.title = title;
    if (description !== undefined) issue.description = description;
    if (labels) issue.labels = labels;
    if (milestone !== undefined) issue.milestone = milestone;

    if (assignees) {
      const assigneeIds = [];
      for (const item of assignees) {
        if (typeof item === 'string' && item.length < 24) {
          const u = await User.findOne({ username: item.toLowerCase() });
          if (u) assigneeIds.push(u._id);
        } else {
          assigneeIds.push(item);
        }
      }
      issue.assignees = assigneeIds;
    }

    if (state && state !== issue.state) {
      issue.state = state;
      if (state === 'closed') {
        issue.closedAt = new Date();
        issue.closedBy = req.user._id;
        issue.timeline.push({
          actor: req.user._id,
          type: 'closed',
          metadata: {}
        });
      } else if (state === 'open') {
        issue.closedAt = null;
        issue.closedBy = null;
        issue.timeline.push({
          actor: req.user._id,
          type: 'reopened',
          metadata: {}
        });
      }
    }

    await issue.save();

    await issue.populate([
      { path: 'author', select: 'username name avatar' },
      { path: 'assignees', select: 'username name avatar' },
      { path: 'comments.author', select: 'username name avatar' },
      { path: 'timeline.actor', select: 'username name avatar' }
    ]);

    return res.status(200).json({
      success: true,
      message: 'Issue updated successfully',
      issue
    });
  } catch (error) {
    next(error);
  }
};

const addIssueComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { body } = req.body;

    if (!body || !body.trim()) {
      return res.status(400).json({ success: false, message: 'Comment body cannot be empty' });
    }

    const issue = await Issue.findById(id);
    if (!issue) return res.status(404).json({ success: false, message: 'Issue not found' });

    issue.comments.push({
      author: req.user._id,
      body: body.trim()
    });

    await issue.save();

    // Notify issue author if commenter is someone else
    if (issue.author.toString() !== req.user._id.toString()) {
      await notificationService.createNotification({
        recipient: issue.author,
        sender: req.user._id,
        type: 'comment_added',
        repository: issue.repository,
        entityType: 'issue',
        entityId: issue._id,
        title: `New Comment on Issue #${issue.number}`,
        message: `${req.user.username} commented on "${issue.title}"`
      });
    }

    await issue.populate('comments.author', 'username name avatar');
    const newComment = issue.comments[issue.comments.length - 1];

    return res.status(201).json({
      success: true,
      message: 'Comment added',
      comment: newComment
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getIssues,
  createIssue,
  getIssueDetail,
  updateIssue,
  addIssueComment
};
