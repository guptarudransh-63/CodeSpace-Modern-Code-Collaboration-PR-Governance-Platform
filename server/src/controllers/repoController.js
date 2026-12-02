const fs = require('fs');
const {
  Repository,
  RepositoryCollaborator,
  User,
  Organization,
  OrgMembership,
  BranchProtectionRule,
  Issue,
  PullRequest,
  ActivityEvent,
  AuditLog
} = require('../models');
const gitService = require('../services/gitService');

const getRepositories = async (req, res, next) => {
  try {
    const { owner, visibility, search } = req.query;
    const query = {};

    if (visibility) {
      query.visibility = visibility;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // Access filtering: unauthenticated only sees public
    if (!req.user) {
      query.visibility = 'public';
    } else {
      // If user is logged in, show public OR repos where user is owner / collaborator
      if (!query.visibility) {
        const collabRepoIds = (
          await RepositoryCollaborator.find({ user: req.user._id }).select('repository')
        ).map((c) => c.repository);

        query.$or = [
          { visibility: 'public' },
          { owner: req.user._id },
          { _id: { $in: collabRepoIds } }
        ];
      }
    }

    const repos = await Repository.find(query)
      .populate('owner', 'username name avatar')
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: repos.length,
      repositories: repos
    });
  } catch (error) {
    next(error);
  }
};

const createRepository = async (req, res, next) => {
  try {
    const {
      name,
      description,
      visibility = 'public',
      defaultBranch = 'main',
      initReadme = true,
      license = 'MIT',
      gitignore = 'Node',
      organizationId
    } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Repository name is required' });
    }

    let ownerId = req.user._id;
    let ownerType = 'User';
    let org = null;
    let ownerSlug = req.user.username;

    if (organizationId) {
      org = await Organization.findById(organizationId);
      if (!org) {
        return res.status(404).json({ success: false, message: 'Organization not found' });
      }
      ownerId = org.owner;
      ownerType = 'Organization';
      ownerSlug = org.slug;
    }

    const repoSlug = name.toLowerCase().replace(/[^a-z0-9_\-\.]/g, '-');

    // Check unique
    const existing = await Repository.findOne({
      slug: repoSlug,
      ownerType,
      ...(org ? { organization: org._id } : { owner: req.user._id })
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `A repository named "${name}" already exists for ${ownerSlug}`
      });
    }

    const gitPath = gitService.getRepoPath(ownerSlug, repoSlug);

    // Initialize real Git repository on disk
    await gitService.initRepo(gitPath, {
      defaultBranch,
      initReadme,
      readmeTitle: name,
      description,
      license,
      gitignore,
      authorName: req.user.name || req.user.username,
      authorEmail: req.user.email
    });

    // Create DB entry
    const repository = await Repository.create({
      name,
      slug: repoSlug,
      owner: req.user._id,
      ownerType,
      organization: org ? org._id : null,
      description: description || '',
      visibility,
      defaultBranch,
      gitPath,
      license
    });

    // Add owner as collaborator
    await RepositoryCollaborator.create({
      repository: repository._id,
      user: req.user._id,
      role: 'owner'
    });

    // Record activity
    await ActivityEvent.create({
      repository: repository._id,
      actor: req.user._id,
      eventType: 'created',
      entityType: 'repository',
      entityId: repository._id,
      metadata: { name: repository.name, visibility: repository.visibility }
    });

    return res.status(201).json({
      success: true,
      message: 'Repository created successfully',
      repository
    });
  } catch (error) {
    next(error);
  }
};

const getRepoDetail = async (req, res) => {
  return res.status(200).json({
    success: true,
    repository: req.repository,
    userRole: req.userRepoRole
  });
};

const updateRepository = async (req, res, next) => {
  try {
    const { description, visibility, defaultBranch, topics, isArchived } = req.body;
    const repo = req.repository;

    if (description !== undefined) repo.description = description;
    if (visibility) repo.visibility = visibility;
    if (defaultBranch) repo.defaultBranch = defaultBranch;
    if (topics) repo.topics = topics;
    if (isArchived !== undefined) repo.isArchived = isArchived;

    await repo.save();

    return res.status(200).json({
      success: true,
      message: 'Repository updated successfully',
      repository: repo
    });
  } catch (error) {
    next(error);
  }
};

const deleteRepository = async (req, res, next) => {
  try {
    const repo = req.repository;

    // Remove git directory from disk if exists
    if (fs.existsSync(repo.gitPath)) {
      fs.rmSync(repo.gitPath, { recursive: true, force: true });
    }

    // Clean up related DB entities
    await RepositoryCollaborator.deleteMany({ repository: repo._id });
    await BranchProtectionRule.deleteMany({ repository: repo._id });
    await Issue.deleteMany({ repository: repo._id });
    await PullRequest.deleteMany({ repository: repo._id });
    await Repository.findByIdAndDelete(repo._id);

    await AuditLog.create({
      actor: req.user._id,
      action: 'REPOSITORY_DELETED',
      entityType: 'Repository',
      entityId: repo._id,
      details: { slug: repo.slug, name: repo.name }
    });

    return res.status(200).json({
      success: true,
      message: `Repository "${repo.name}" was permanently deleted`
    });
  } catch (error) {
    next(error);
  }
};

const getCollaborators = async (req, res, next) => {
  try {
    const collabs = await RepositoryCollaborator.find({ repository: req.repository._id })
      .populate('user', 'username name email avatar');

    return res.status(200).json({
      success: true,
      collaborators: collabs
    });
  } catch (error) {
    next(error);
  }
};

const addCollaborator = async (req, res, next) => {
  try {
    const { username, role = 'contributor' } = req.body;

    const userToAdd = await User.findOne({ username: username.toLowerCase() });
    if (!userToAdd) {
      return res.status(404).json({ success: false, message: `User "${username}" not found` });
    }

    const existing = await RepositoryCollaborator.findOne({
      repository: req.repository._id,
      user: userToAdd._id
    });

    if (existing) {
      existing.role = role;
      await existing.save();
      return res.status(200).json({
        success: true,
        message: 'Collaborator permission updated',
        collaborator: existing
      });
    }

    const collab = await RepositoryCollaborator.create({
      repository: req.repository._id,
      user: userToAdd._id,
      role
    });

    return res.status(201).json({
      success: true,
      message: 'Collaborator added successfully',
      collaborator: collab
    });
  } catch (error) {
    next(error);
  }
};

const removeCollaborator = async (req, res, next) => {
  try {
    const { userId } = req.params;
    await RepositoryCollaborator.findOneAndDelete({
      repository: req.repository._id,
      user: userId
    });

    return res.status(200).json({
      success: true,
      message: 'Collaborator removed'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRepositories,
  createRepository,
  getRepoDetail,
  updateRepository,
  deleteRepository,
  getCollaborators,
  addCollaborator,
  removeCollaborator
};
