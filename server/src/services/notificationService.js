const Notification = require('../models/Notification');
const { emitToUser } = require('../sockets/socketManager');

const createNotification = async ({
  recipientId,
  type = 'SYSTEM',
  title,
  message,
  link = '',
  metadata = {},
}) => {
  if (!recipientId) return null;
  const notification = await Notification.create({
    recipientId,
    type,
    title,
    message,
    link,
    metadata,
  });
  emitToUser(recipientId, 'notification:new', notification.toJSON());
  return notification;
};

module.exports = { createNotification };
