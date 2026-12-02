const mongoose = require('mongoose');

const repositorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      match: /^[a-zA-Z0-9_\-\.]+$/
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    ownerType: {
      type: String,
      enum: ['User', 'Organization'],
      default: 'User'
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      default: null
    },
    description: {
      type: String,
      default: '',
      maxlength: 1000
    },
    visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'public',
      index: true
    },
    defaultBranch: {
      type: String,
      default: 'main',
      trim: true
    },
    gitPath: {
      type: String,
      required: true
    },
    topics: [
      {
        type: String,
        trim: true,
        lowercase: true
      }
    ],
    license: {
      type: String,
      default: 'MIT'
    },
    isArchived: {
      type: Boolean,
      default: false
    },
    starsCount: {
      type: Number,
      default: 0
    },
    forksCount: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

// Unique index: a user or org cannot have two repos with the same slug
repositorySchema.index({ owner: 1, slug: 1 }, { unique: true });
repositorySchema.index({ visibility: 1, createdAt: -1 });

const Repository = mongoose.model('Repository', repositorySchema);
module.exports = Repository;
