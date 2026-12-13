const http = require('http');
const { Server } = require('socket.io');
const app = require('./src/app');
const env = require('./src/config/env');
const { corsOptions } = require('./src/config/cors');
const { connectDB } = require('./src/config/db');
const { initSocket } = require('./src/sockets/socketManager');
const { startReminderJob } = require('./src/jobs/reminderJob');

const server = http.createServer(app);

const io = new Server(server, {
  cors: corsOptions,
});

initSocket(io);

const bootstrap = async () => {
  try {
    if (
      env.nodeEnv === 'production' &&
      (env.jwtAccessSecret.includes('wedora_dev_') ||
        env.jwtRefreshSecret.includes('wedora_dev_'))
    ) {
      console.warn(
        '[SecurityWarning] Using default development JWT secrets in production. Set strong JWT_ACCESS_SECRET and JWT_REFRESH_SECRET values.'
      );
    }

    await connectDB();
    console.log('Connected to MongoDB');
    startReminderJob();
    server.listen(env.port, () => {
      console.log(`Wedora API server listening on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('Failed to start Wedora server:', err.message);
    process.exit(1);
  }
};

bootstrap();
