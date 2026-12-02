const express = require('express');
const router = express.Router();
const protectionController = require('../controllers/protectionAndChecksController');
const { requireAuth, optionalAuth } = require('../middleware/authJwt');
const { checkRepoAccess } = require('../middleware/repoAccess');

// Branch Protection Rules
router.get('/repositories/:owner/:repo/branch-protection', optionalAuth, checkRepoAccess('read'), protectionController.getBranchProtectionRules);
router.post('/repositories/:owner/:repo/branch-protection', requireAuth, checkRepoAccess('admin'), protectionController.createBranchProtectionRule);
router.patch('/branch-protection/:id', requireAuth, protectionController.updateBranchProtectionRule);
router.delete('/branch-protection/:id', requireAuth, protectionController.deleteBranchProtectionRule);

// Check Runs
router.get('/pulls/:id/checks', optionalAuth, protectionController.getPullRequestChecks);
router.post('/pulls/:id/checks', requireAuth, protectionController.triggerPullRequestChecks);
router.patch('/checks/:id', requireAuth, protectionController.updateCheckRun);

module.exports = router;
