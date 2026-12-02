const { Notification, Repository, Issue, PullRequest, User, Organization, ActivityEvent } = require('../models');

const getNotifications = async (req, res, next) => {
  try {
    const { unreadOnly } = req.query;
    const query = { recipient: req.user._id };

    if (unreadOnly === 'true') {
      query.isRead = false;
    }

    const notifications = await Notification.find(query)
      .populate('sender', 'username name avatar')
      .populate('repository', 'name slug owner')
      .sort({ createdAt: -1 })
      .limit(50);

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false
    });

    return res.status(200).json({
      success: true,
      unreadCount,
      notifications
    });
  } catch (error) {
    next(error);
  }
};

const markNotificationRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    await Notification.findOneAndUpdate(
      { _id: id, recipient: req.user._id },
      { isRead: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    next(error);
  }
};

const markAllNotificationsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true }
    );

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    next(error);
  }
};

const search = async (req, res, next) => {
  try {
    const { q, type } = req.query;

    if (!q || !q.trim()) {
      return res.status(200).json({
        success: true,
        repositories: [],
        issues: [],
        pullRequests: [],
        users: []
      });
    }

    const regex = new RegExp(q.trim(), 'i');

    const results = {};

    if (!type || type === 'repositories') {
      const repoQuery = {
        $or: [{ name: regex }, { description: regex }, { topics: regex }]
      };
      if (!req.user) {
        repoQuery.visibility = 'public';
      }
      results.repositories = await Repository.find(repoQuery)
        .populate('owner', 'username name avatar')
        .limit(15);
    }

    if (!type || type === 'issues') {
      results.issues = await Issue.find({
        $or: [{ title: regex }, { description: regex }]
      })
        .populate('repository', 'name slug owner')
        .populate('author', 'username name avatar')
        .limit(15);
    }

    if (!type || type === 'pull_requests') {
      results.pullRequests = await PullRequest.find({
        $or: [{ title: regex }, { description: regex }]
      })
        .populate('repository', 'name slug owner')
        .populate('author', 'username name avatar')
        .limit(15);
    }

    if (!type || type === 'users') {
      results.users = await User.find({
        $or: [{ username: regex }, { name: regex }]
      })
        .select('username name avatar biography')
        .limit(15);
    }

    return res.status(200).json({
      success: true,
      query: q,
      results
    });
  } catch (error) {
    next(error);
  }
};

const getActivityFeed = async (req, res, next) => {
  try {
    const { repositoryId, limit = 30 } = req.query;
    const query = {};

    if (repositoryId) {
      query.repository = repositoryId;
    }

    const activities = await ActivityEvent.find(query)
      .populate('actor', 'username name avatar')
      .populate('repository', 'name slug owner')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit, 10));

    return res.status(200).json({
      success: true,
      activities
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  search,
  getActivityFeed
};
