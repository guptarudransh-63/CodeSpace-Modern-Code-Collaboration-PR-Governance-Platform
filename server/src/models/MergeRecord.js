const mongoose = require('mongoose');

const mergeRecordSchema = new mongoose.Schema(
  {
    pullRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PullRequest',
      required: true,
      index: true
    },
    repository: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Repository',
      required: true,
      index: true
    },
    sourceBranch: {
      type: String,
      required: true
    },
    targetBranch: {
      type: String,
      required: true
    },
    sourceSha: {
      type: String,
      required: true
    },
    targetSha: {
      type: String,
      required: true
    },
    resultingSha: {
      type: String,
      required: true
    },
    mergeMethod: {
      type: String,
      enum: ['merge_commit', 'squash', 'rebase'],
      default: 'merge_commit'
    },
    mergedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    mergedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

const MergeRecord = mongoose.model('MergeRecord', mergeRecordSchema);
module.exports = MergeRecord;
