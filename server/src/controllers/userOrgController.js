const { User, Organization, OrgMembership, Repository, ActivityEvent } = require('../models');

const getUserProfile = async (req, res, next) => {
  try {
    const { username } = req.params;
    const user = await User.findOne({ username: username.toLowerCase() });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Public repositories of this user
    const repos = await Repository.find({
      owner: user._id,
      ownerType: 'User',
      visibility: 'public'
    }).sort({ updatedAt: -1 });

    // Recent activity
    const activities = await ActivityEvent.find({ actor: user._id })
      .populate('repository', 'name slug owner')
      .sort({ createdAt: -1 })
      .limit(20);

    return res.status(200).json({
      success: true,
      user: user.toSafeJSON(),
      repositories: repos,
      activities
    });
  } catch (error) {
    next(error);
  }
};

const updateMe = async (req, res, next) => {
  try {
    const { name, biography, avatar } = req.body;
    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (biography !== undefined) user.biography = biography;
    if (avatar) user.avatar = avatar;

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: user.toSafeJSON()
    });
  } catch (error) {
    next(error);
  }
};

const createOrg = async (req, res, next) => {
  try {
    const { name, slug, description, avatar } = req.body;

    if (!name || !slug) {
      return res.status(400).json({ success: false, message: 'Name and slug are required' });
    }

    const existing = await Organization.findOne({ slug: slug.toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Organization slug is already taken' });
    }

    const org = await Organization.create({
      name,
      slug: slug.toLowerCase(),
      description: description || '',
      avatar: avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${slug}`,
      owner: req.user._id
    });

    // Add creator as owner member
    await OrgMembership.create({
      organization: org._id,
      user: req.user._id,
      role: 'owner',
      status: 'active'
    });

    return res.status(201).json({
      success: true,
      message: 'Organization created successfully',
      organization: org
    });
  } catch (error) {
    next(error);
  }
};

const getOrg = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const org = await Organization.findOne({ slug: slug.toLowerCase() }).populate('owner', 'username name avatar');

    if (!org) {
      return res.status(404).json({ success: false, message: 'Organization not found' });
    }

    // Members
    const memberships = await OrgMembership.find({
      organization: org._id,
      status: 'active'
    }).populate('user', 'username name avatar role');

    // Repos
    const repos = await Repository.find({
      organization: org._id,
      visibility: 'public'
    }).sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      organization: org,
      members: memberships,
      repositories: repos
    });
  } catch (error) {
    next(error);
  }
};

const addOrgMember = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { username, role = 'member' } = req.body;

    const org = await Organization.findById(id);
    if (!org) return res.status(404).json({ success: false, message: 'Organization not found' });

    // Check authorization: only org owner or admin can add members
    const callerMembership = await OrgMembership.findOne({
      organization: org._id,
      user: req.user._id,
      status: 'active'
    });

    if (!callerMembership || (callerMembership.role !== 'owner' && callerMembership.role !== 'admin')) {
      return res.status(403).json({ success: false, message: 'Permission denied: Org Admin required' });
    }

    const userToAdd = await User.findOne({ username: username.toLowerCase() });
    if (!userToAdd) {
      return res.status(404).json({ success: false, message: `User "${username}" not found` });
    }

    const existing = await OrgMembership.findOne({ organization: org._id, user: userToAdd._id });
    if (existing) {
      return res.status(409).json({ success: false, message: 'User is already a member of this organization' });
    }

    const membership = await OrgMembership.create({
      organization: org._id,
      user: userToAdd._id,
      role,
      status: 'active'
    });

    return res.status(201).json({
      success: true,
      message: 'Member added successfully',
      membership
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUserProfile,
  updateMe,
  createOrg,
  getOrg,
  addOrgMember
};
