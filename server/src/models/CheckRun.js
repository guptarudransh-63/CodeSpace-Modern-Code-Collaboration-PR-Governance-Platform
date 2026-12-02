const mongoose = require('mongoose');

const checkRunSchema = new mongoose.Schema(
  {
    pullRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PullRequest',
      required: true,
      index: true
    },
    commitSha: {
      type: String,
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: ['queued', 'in_progress', 'completed'],
      default: 'queued'
    },
    conclusion: {
      type: String,
      enum: ['success', 'failure', 'neutral', 'cancelled', null],
      default: null
    },
    startedAt: {
      type: Date,
      default: null
    },
    completedAt: {
      type: Date,
      default: null
    },
    summary: {
      type: String,
      default: ''
    },
    logs: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

checkRunSchema.index({ pullRequest: 1, commitSha: 1, name: 1 }, { unique: true });

const CheckRun = mongoose.model('CheckRun', checkRunSchema);
module.exports = CheckRun;
