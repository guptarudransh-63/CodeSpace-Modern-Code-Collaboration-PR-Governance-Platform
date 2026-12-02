const mongoose = require('mongoose');

const repositoryCollaboratorSchema = new mongoose.Schema(
  {
    repository: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Repository',
      required: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['owner', 'maintainer', 'contributor', 'readonly'],
      default: 'contributor'
    }
  },
  {
    timestamps: true
  }
);

repositoryCollaboratorSchema.index({ repository: 1, user: 1 }, { unique: true });

const RepositoryCollaborator = mongoose.model('RepositoryCollaborator', repositoryCollaboratorSchema);
module.exports = RepositoryCollaborator;
