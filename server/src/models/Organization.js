const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: /^[a-zA-Z0-9_\-]+$/
    },
    description: {
      type: String,
      default: '',
      maxlength: 500
    },
    avatar: {
      type: String,
      default: ''
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    settings: {
      defaultRepoVisibility: {
        type: String,
        enum: ['public', 'private'],
        default: 'public'
      },
      membersCanCreateRepos: {
        type: Boolean,
        default: true
      }
    }
  },
  {
    timestamps: true
  }
);

const Organization = mongoose.model('Organization', organizationSchema);
module.exports = Organization;
