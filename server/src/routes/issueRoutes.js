const express = require('express');
const router = express.Router();
const issueController = require('../controllers/issueController');
const { requireAuth, optionalAuth } = require('../middleware/authJwt');
const { checkRepoAccess } = require('../middleware/repoAccess');

router.get('/repositories/:owner/:repo/issues', optionalAuth, checkRepoAccess('read'), issueController.getIssues);
router.post('/repositories/:owner/:repo/issues', requireAuth, checkRepoAccess('write'), issueController.createIssue);

router.get('/issues/:id', optionalAuth, issueController.getIssueDetail);
router.patch('/issues/:id', requireAuth, issueController.updateIssue);
router.post('/issues/:id/comments', requireAuth, issueController.addIssueComment);

module.exports = router;
