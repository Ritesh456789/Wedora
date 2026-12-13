const jwt = require('jsonwebtoken');
const env = require('../config/env');

let ioInstance = null;

const initSocket = (io) => {
  ioInstance = io;

  io.use((socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace('Bearer ', '');
    if (!token) {
      return next(new Error('Unauthorized socket connection'));
    }
    try {
      const decoded = jwt.verify(token, env.jwtAccessSecret);
      socket.userId = decoded.sub;
      socket.userRole = decoded.role;
      next();
    } catch (_err) {
      next(new Error('Invalid socket token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
    socket.on('disconnect', () => {
      // Cleanup handled automatically by Socket.IO
    });
  });
};

const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
};

module.exports = { initSocket, emitToUser };
