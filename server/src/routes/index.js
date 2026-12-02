const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const userOrgRoutes = require('./userOrgRoutes');
const repoRoutes = require('./repoRoutes');
const gitRoutes = require('./gitRoutes');
const issueRoutes = require('./issueRoutes');
const pullRequestRoutes = require('./pullRequestRoutes');
const protectionAndChecksRoutes = require('./protectionAndChecksRoutes');
const notificationAndSearchRoutes = require('./notificationAndSearchRoutes');

// Mount routes under /api/v1
router.use('/auth', authRoutes);
router.use('/', userOrgRoutes);
router.use('/', repoRoutes);
router.use('/', gitRoutes);
router.use('/', issueRoutes);
router.use('/', pullRequestRoutes);
router.use('/', protectionAndChecksRoutes);
router.use('/', notificationAndSearchRoutes);

// Health check
router.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'CodeSpace API', timestamp: new Date() });
});

module.exports = router;
