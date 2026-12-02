const mongoose = require('mongoose');

const orgMembershipSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['owner', 'admin', 'member'],
      default: 'member'
    },
    status: {
      type: String,
      enum: ['active', 'invited'],
      default: 'active'
    }
  },
  {
    timestamps: true
  }
);

orgMembershipSchema.index({ organization: 1, user: 1 }, { unique: true });

const OrgMembership = mongoose.model('OrgMembership', orgMembershipSchema);
module.exports = OrgMembership;
