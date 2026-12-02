const express = require('express');
const router = express.Router();
const userOrgController = require('../controllers/userOrgController');
const { requireAuth, optionalAuth } = require('../middleware/authJwt');

// User profile routes
router.get('/users/:username', optionalAuth, userOrgController.getUserProfile);
router.patch('/users/me', requireAuth, userOrgController.updateMe);

// Organization routes
router.post('/organizations', requireAuth, userOrgController.createOrg);
router.get('/organizations/:slug', optionalAuth, userOrgController.getOrg);
router.post('/organizations/:id/members', requireAuth, userOrgController.addOrgMember);

module.exports = router;
