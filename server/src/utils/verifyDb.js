const env = require('../config/env'); // Ensure dotenv loads before DB connection
const { connectDB, disconnectDB, redactCredentials } = require('../config/db');

const verifyDb = async () => {
  try {
    const conn = await connectDB(env.mongodbUri);
    await conn.connection.db.admin().ping();
    console.log(
      `MongoDB connected successfully -> host: ${conn.connection.host}, database: ${conn.connection.name}`
    );
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error(redactCredentials(err.message));
    process.exit(1);
  }
};

verifyDb();
