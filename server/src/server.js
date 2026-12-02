require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const { connectDB } = require('./config/db');
const notificationService = require('./services/notificationService');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Setup Socket.IO
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST']
  }
});

notificationService.setSocketIO(io);

io.on('connection', (socket) => {
  // Join user private room for notifications
  socket.on('join_user', (userId) => {
    if (userId) {
      socket.join(`user:${userId}`);
    }
  });

  // Join repository room for live updates
  socket.on('join_repo', (repoId) => {
    if (repoId) {
      socket.join(`repo:${repoId}`);
    }
  });

  socket.on('leave_repo', (repoId) => {
    if (repoId) {
      socket.leave(`repo:${repoId}`);
    }
  });
});

const startServer = async () => {
  try {
    await connectDB();
    server.listen(PORT, () => {
      console.log(`[CodeSpace Server] Running on http://localhost:${PORT}`);
      console.log(`[CodeSpace Docs] Swagger UI at http://localhost:${PORT}/api/docs`);
    });
  } catch (error) {
    console.error('[CodeSpace Server] Failed to start:', error.message);
    process.exit(1);
  }
};

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

module.exports = { app, server, io };
