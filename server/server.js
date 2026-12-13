const http = require('http');
const { Server } = require('socket.io');
const app = require('./src/app');
const env = require('./src/config/env');
const { connectDB } = require('./src/config/db');
const { initSocket } = require('./src/sockets/socketManager');
const { startReminderJob } = require('./src/jobs/reminderJob');

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: [env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  },
});

initSocket(io);

const bootstrap = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB');
    startReminderJob();
    server.listen(env.port, () => {
      console.log(`Wedora API server running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start Wedora server:', err.message);
    process.exit(1);
  }
};

bootstrap();
