const mongoose = require('mongoose');

const prCommentSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    body: {
      type: String,
      required: true,
      maxlength: 10000
    }
  },
  {
    timestamps: true
  }
);

const prTimelineEventSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    type: {
      type: String,
      enum: [
        'created',
        'closed',
        'reopened',
        'draft_converted',
        'reviewer_requested',
        'review_submitted',
        'head_pushed',
        'merged'
      ],
      required: true
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }
);

const pullRequestSchema = new mongoose.Schema(
  {
    repository: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Repository',
      required: true
    },
    number: {
      type: Number,
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 256
    },
    description: {
      type: String,
      default: '',
      maxlength: 20000
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    sourceBranch: {
      type: String,
      required: true,
      trim: true
    },
    targetBranch: {
      type: String,
      required: true,
      trim: true
    },
    sourceSha: {
      type: String,
      default: ''
    },
    targetSha: {
      type: String,
      default: ''
    },
    state: {
      type: String,
      enum: ['open', 'draft', 'merged', 'closed'],
      default: 'open',
      index: true
    },
    isDraft: {
      type: Boolean,
      default: false
    },
    requestedReviewers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    labels: [
      {
        type: String,
        trim: true
      }
    ],
    milestone: {
      type: String,
      default: ''
    },
    linkedIssues: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Issue'
      }
    ],
    mergeMetadata: {
      mergedAt: { type: Date, default: null },
      mergedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      mergeMethod: {
        type: String,
        enum: ['merge_commit', 'squash', 'rebase'],
        default: 'merge_commit'
      },
      mergeCommitSha: { type: String, default: null }
    },
    closedAt: {
      type: Date,
      default: null
    },
    closedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    comments: [prCommentSchema],
    timeline: [prTimelineEventSchema]
  },
  {
    timestamps: true
  }
);

pullRequestSchema.index({ repository: 1, number: 1 }, { unique: true });
pullRequestSchema.index({ repository: 1, state: 1, createdAt: -1 });
pullRequestSchema.index({ title: 'text', description: 'text' });

const PullRequest = mongoose.model('PullRequest', pullRequestSchema);
module.exports = PullRequest;
