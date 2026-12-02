const mongoose = require('mongoose');

const reviewCommentSchema = new mongoose.Schema(
  {
    pullRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PullRequest',
      required: true,
      index: true
    },
    review: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PullRequestReview',
      default: null
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    filePath: {
      type: String,
      required: true
    },
    line: {
      type: Number,
      required: true
    },
    side: {
      type: String,
      enum: ['LEFT', 'RIGHT'],
      default: 'RIGHT'
    },
    commitSha: {
      type: String,
      required: true
    },
    body: {
      type: String,
      required: true,
      maxlength: 10000
    },
    isResolved: {
      type: Boolean,
      default: false
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    parentComment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReviewComment',
      default: null
    }
  },
  {
    timestamps: true
  }
);

reviewCommentSchema.index({ pullRequest: 1, filePath: 1, line: 1 });

const ReviewComment = mongoose.model('ReviewComment', reviewCommentSchema);
module.exports = ReviewComment;
