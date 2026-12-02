const mongoose = require('mongoose');

const issueCommentSchema = new mongoose.Schema(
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

const issueEventSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    type: {
      type: String,
      enum: ['created', 'closed', 'reopened', 'assigned', 'unassigned', 'labeled', 'unlabeled', 'linked_pr'],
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

const issueSchema = new mongoose.Schema(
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
    assignees: [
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
    state: {
      type: String,
      enum: ['open', 'closed'],
      default: 'open',
      index: true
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
    comments: [issueCommentSchema],
    timeline: [issueEventSchema]
  },
  {
    timestamps: true
  }
);

issueSchema.index({ repository: 1, number: 1 }, { unique: true });
issueSchema.index({ repository: 1, state: 1, createdAt: -1 });
issueSchema.index({ title: 'text', description: 'text' });

const Issue = mongoose.model('Issue', issueSchema);
module.exports = Issue;
