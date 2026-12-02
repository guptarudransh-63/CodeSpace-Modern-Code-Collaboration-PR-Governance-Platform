const { Notification } = require('../models');

class NotificationService {
  constructor() {
    this.io = null;
  }

  setSocketIO(io) {
    this.io = io;
  }

  /**
   * Creates a persisted notification and emits real-time event if connected
   */
  async createNotification(data) {
    try {
      const notification = await Notification.create(data);

      if (this.io) {
        // Emit to user room
        this.io.to(`user:${data.recipient.toString()}`).emit('notification', notification);
      }

      return notification;
    } catch (error) {
      console.error('[NotificationService] Error creating notification:', error.message);
      return null;
    }
  }

  /**
   * Broadcasts a repository activity event to repo channel
   */
  broadcastRepoEvent(repoId, eventName, payload) {
    if (this.io) {
      this.io.to(`repo:${repoId.toString()}`).emit(eventName, payload);
    }
  }
}

module.exports = new NotificationService();
