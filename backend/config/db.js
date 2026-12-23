const mongoose = require('mongoose');

let connectionPromise = null;

const connectDB = async () => {
  if (process.env.NODE_ENV === 'test') {
    return null;
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured.');
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 2500
    }).then((conn) => {
      console.log(`[MongoDB Connected]: ${conn.connection.host}`);
      return conn;
    }).catch((error) => {
      connectionPromise = null;
      console.error(`[MongoDB Connection Error]: ${error.name}`);
      throw new Error('MongoDB connection failed.');
    });
  }

  return connectionPromise;
};

module.exports = connectDB;
