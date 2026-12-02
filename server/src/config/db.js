const mongoose = require('mongoose');

const connectDB = async (customUri) => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  const uri = customUri || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codespace';
  try {
    const conn = await mongoose.connect(uri, {
      autoIndex: true
    });
    console.log(`[Database] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`[Database] MongoDB connection error: ${error.message}`);
    throw error;
  }
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

module.exports = { connectDB, disconnectDB };
