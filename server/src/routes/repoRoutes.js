const express = require('express');
const router = express.Router();
const repoController = require('../controllers/repoController');
const { requireAuth, optionalAuth } = require('../middleware/authJwt');
const { checkRepoAccess } = require('../middleware/repoAccess');

router.get('/repositories', optionalAuth, repoController.getRepositories);
router.post('/repositories', requireAuth, repoController.createRepository);

router.get('/repositories/:owner/:repo', optionalAuth, checkRepoAccess('read'), repoController.getRepoDetail);
router.patch('/repositories/:owner/:repo', requireAuth, checkRepoAccess('admin'), repoController.updateRepository);
router.delete('/repositories/:owner/:repo', requireAuth, checkRepoAccess('admin'), repoController.deleteRepository);

router.get('/repositories/:owner/:repo/collaborators', optionalAuth, checkRepoAccess('read'), repoController.getCollaborators);
router.post('/repositories/:owner/:repo/collaborators', requireAuth, checkRepoAccess('admin'), repoController.addCollaborator);
router.delete('/repositories/:owner/:repo/collaborators/:userId', requireAuth, checkRepoAccess('admin'), repoController.removeCollaborator);

module.exports = router;
