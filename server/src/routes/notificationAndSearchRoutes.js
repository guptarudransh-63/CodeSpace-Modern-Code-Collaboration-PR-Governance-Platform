const express = require('express');
const router = express.Router();
const controller = require('../controllers/notificationAndSearchController');
const { requireAuth, optionalAuth } = require('../middleware/authJwt');

router.get('/notifications', requireAuth, controller.getNotifications);
router.post('/notifications/:id/read', requireAuth, controller.markNotificationRead);
router.post('/notifications/read-all', requireAuth, controller.markAllNotificationsRead);

router.get('/search', optionalAuth, controller.search);
router.get('/activity', optionalAuth, controller.getActivityFeed);

module.exports = router;
