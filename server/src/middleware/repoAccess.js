const { Repository, RepositoryCollaborator, User, Organization, OrgMembership } = require('../models');

/**
 * Resolves repository by :owner/:repo or req.params.owner / req.params.repo
 * Checks visibility against req.user.
 * Populates req.repository and req.userRepoRole ('owner', 'maintainer', 'contributor', 'readonly', null).
 */
const checkRepoAccess = (accessLevel = 'read') => {
  return async (req, res, next) => {
    try {
      const { owner: ownerParam, repo: repoParam } = req.params;
      if (!ownerParam || !repoParam) {
        return res.status(400).json({ success: false, message: 'Owner and repository parameters are required' });
      }

      // Check if owner is a User or Organization
      const ownerUser = await User.findOne({ username: ownerParam.toLowerCase() });
      const ownerOrg = !ownerUser ? await Organization.findOne({ slug: ownerParam.toLowerCase() }) : null;

      if (!ownerUser && !ownerOrg) {
        return res.status(404).json({ success: false, message: `Owner "${ownerParam}" not found` });
      }

      const query = {
        slug: repoParam.toLowerCase(),
        ownerType: ownerUser ? 'User' : 'Organization',
        ...(ownerUser ? { owner: ownerUser._id } : { organization: ownerOrg._id })
      };

      const repository = await Repository.findOne(query).populate('owner', 'username name avatar');
      if (!repository) {
        return res.status(404).json({ success: false, message: `Repository "${ownerParam}/${repoParam}" not found` });
      }

      req.repository = repository;
      req.repoOwner = ownerUser || ownerOrg;

      let userRole = null;

      if (req.user) {
        // Check if user is direct owner
        if (ownerUser && repository.owner._id.toString() === req.user._id.toString()) {
          userRole = 'owner';
        } else if (ownerOrg) {
          // Check org membership
          const membership = await OrgMembership.findOne({
            organization: ownerOrg._id,
            user: req.user._id,
            status: 'active'
          });
          if (membership) {
            if (membership.role === 'owner' || membership.role === 'admin') {
              userRole = 'owner';
            } else {
              userRole = 'maintainer';
            }
          }
        }

        // Check explicit repository collaborator role
        if (!userRole) {
          const collab = await RepositoryCollaborator.findOne({
            repository: repository._id,
            user: req.user._id
          });
          if (collab) {
            userRole = collab.role;
          }
        }
      }

      req.userRepoRole = userRole;

      // Access checks
      if (repository.visibility === 'private') {
        if (!req.user) {
          return res.status(401).json({ success: false, message: 'Authentication required to access private repository' });
        }
        if (!userRole) {
          return res.status(403).json({ success: false, message: 'You do not have access to this private repository' });
        }
      }

      // If write access required
      if (accessLevel === 'write' && (!userRole || userRole === 'readonly')) {
        return res.status(403).json({ success: false, message: 'Write permission required for this operation' });
      }

      // If admin/owner access required
      if (accessLevel === 'admin' && userRole !== 'owner') {
        return res.status(403).json({ success: false, message: 'Owner or administrative permission required for this operation' });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

const requireRepoRole = (allowedRoles = ['owner', 'maintainer']) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    if (!req.userRepoRole || !allowedRoles.includes(req.userRepoRole)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: requires one of the following roles: ${allowedRoles.join(', ')}`
      });
    }
    next();
  };
};

module.exports = {
  checkRepoAccess,
  requireRepoRole
};
