const express = require('express');
const router = express.Router();
const gitController = require('../controllers/gitController');
const { requireAuth, optionalAuth } = require('../middleware/authJwt');
const { checkRepoAccess } = require('../middleware/repoAccess');

// Branches
router.get('/repositories/:owner/:repo/branches', optionalAuth, checkRepoAccess('read'), gitController.getBranches);
router.post('/repositories/:owner/:repo/branches', requireAuth, checkRepoAccess('write'), gitController.createBranch);
router.delete('/repositories/:owner/:repo/branches/:branch', requireAuth, checkRepoAccess('write'), gitController.deleteBranch);

// Commits
router.get('/repositories/:owner/:repo/commits', optionalAuth, checkRepoAccess('read'), gitController.getCommits);
router.get('/repositories/:owner/:repo/commits/:sha', optionalAuth, checkRepoAccess('read'), gitController.getCommitDetail);

// Tree & Blobs
router.get('/repositories/:owner/:repo/tree', optionalAuth, checkRepoAccess('read'), gitController.getTree);
router.get('/repositories/:owner/:repo/blob', optionalAuth, checkRepoAccess('read'), gitController.getBlob);

// Diff & Compare
router.get('/repositories/:owner/:repo/diff', optionalAuth, checkRepoAccess('read'), gitController.getDiff);
router.get('/repositories/:owner/:repo/compare', optionalAuth, checkRepoAccess('read'), gitController.compare);

// Direct file commit
router.post('/repositories/:owner/:repo/files', requireAuth, checkRepoAccess('write'), gitController.commitFile);

module.exports = router;
