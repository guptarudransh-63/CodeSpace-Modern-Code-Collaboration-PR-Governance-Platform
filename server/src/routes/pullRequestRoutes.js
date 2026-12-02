const express = require('express');
const router = express.Router();
const prController = require('../controllers/pullRequestController');
const { requireAuth, optionalAuth } = require('../middleware/authJwt');
const { checkRepoAccess } = require('../middleware/repoAccess');

// Repository scoped PR routes
router.get('/repositories/:owner/:repo/pulls', optionalAuth, checkRepoAccess('read'), prController.getPullRequests);
router.post('/repositories/:owner/:repo/pulls', requireAuth, checkRepoAccess('write'), prController.createPullRequest);

// Individual PR routes
router.get('/pulls/:id', optionalAuth, prController.getPullRequestDetail);
router.patch('/pulls/:id', requireAuth, prController.updatePullRequest);
router.get('/pulls/:id/diff', optionalAuth, prController.getPullRequestDiff);

// Reviews & comments
router.post('/pulls/:id/reviews', requireAuth, prController.submitReview);
router.post('/pulls/:id/comments', requireAuth, prController.addPullRequestComment);
router.patch('/pulls/comments/:commentId/resolve', requireAuth, prController.resolveReviewComment);
router.post('/pulls/reviews/:reviewId/dismiss', requireAuth, prController.dismissReview);

// Merge & Governance
router.get('/pulls/:id/merge-eligibility', optionalAuth, prController.getMergeEligibility);
router.post('/pulls/:id/merge', requireAuth, prController.mergePullRequest);

module.exports = router;
