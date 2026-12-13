const mongoose = require('mongoose');
const env = require('./env');

const redactCredentials = (text = '') =>
  String(text).replace(/(mongodb(?:\+srv)?:\/\/[^:/@\s]+:)([^@\s]+)(@)/gi, '$1***$3');

const connectDB = async (uri = env.mongodbUri) => {
  if (!uri || !String(uri).trim()) {
    throw new Error('MONGODB_URI is not configured in server/.env');
  }

  if (String(uri).includes('<db_password>')) {
    throw new Error(
      'MONGODB_URI still contains the <db_password> placeholder. Replace <db_password> in server/.env with your MongoDB Atlas database password.'
    );
  }

  mongoose.set('strictQuery', true);

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
    });
    return conn;
  } catch (err) {
    const safeMessage = redactCredentials(err.message);
    const sanitizedError = new Error(`MongoDB connection failed: ${safeMessage}`);
    sanitizedError.name = err.name;
    throw sanitizedError;
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();
};

module.exports = { connectDB, disconnectDB, redactCredentials };
