const mongoose = require('mongoose');

const branchProtectionRuleSchema = new mongoose.Schema(
  {
    repository: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Repository',
      required: true
    },
    pattern: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    requiredApprovalsCount: {
      type: Number,
      default: 1,
      min: 0,
      max: 10
    },
    dismissStaleReviewsOnPush: {
      type: Boolean,
      default: true
    },
    requireUpToDateBranch: {
      type: Boolean,
      default: true
    },
    requiredChecks: [
      {
        type: String,
        trim: true
      }
    ],
    restrictMergeToRoles: [
      {
        type: String,
        enum: ['owner', 'maintainer', 'contributor'],
        default: ['owner', 'maintainer']
      }
    ],
    preventForcePush: {
      type: Boolean,
      default: true
    },
    preventDeletion: {
      type: Boolean,
      default: true
    },
    allowAdminBypass: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

branchProtectionRuleSchema.index({ repository: 1, pattern: 1 }, { unique: true });

const BranchProtectionRule = mongoose.model('BranchProtectionRule', branchProtectionRuleSchema);
module.exports = BranchProtectionRule;
