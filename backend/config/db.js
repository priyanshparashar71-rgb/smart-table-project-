const mongoose = require('mongoose');

/**
 * Connects to MongoDB Atlas using Mongoose.
 * Throws if MONGODB_URI is missing or connection fails.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  const dbName = process.env.MONGODB_DB_NAME || 'smart_table_qr';

  const conn = await mongoose.connect(uri, {
    dbName,
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB Connected: ${conn.connection.host} (db: ${conn.connection.name})`);
  return conn;
};

module.exports = connectDB;
