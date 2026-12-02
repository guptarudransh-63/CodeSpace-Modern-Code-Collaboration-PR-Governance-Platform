const mongoose = require('mongoose');

const pullRequestReviewSchema = new mongoose.Schema(
  {
    pullRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PullRequest',
      required: true,
      index: true
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    state: {
      type: String,
      enum: ['approved', 'changes_requested', 'commented', 'dismissed'],
      required: true
    },
    commitSha: {
      type: String,
      required: true
    },
    summary: {
      type: String,
      default: '',
      maxlength: 5000
    },
    isDismissed: {
      type: Boolean,
      default: false
    },
    dismissedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    dismissedReason: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

pullRequestReviewSchema.index({ pullRequest: 1, reviewer: 1, createdAt: -1 });

const PullRequestReview = mongoose.model('PullRequestReview', pullRequestReviewSchema);
module.exports = PullRequestReview;
