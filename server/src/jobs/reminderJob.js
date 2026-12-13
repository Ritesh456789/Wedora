const Task = require('../models/Task');
const Event = require('../models/Event');
const Wedding = require('../models/Wedding');
const { createNotification } = require('../services/notificationService');
const { TASK_STATUS } = require('../utils/constants');

let intervalHandle = null;

const runReminderCheck = async () => {
  const now = new Date();
  const next48Hours = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  try {
    const [upcomingTasks, upcomingEvents] = await Promise.all([
      Task.find({
        status: { $ne: TASK_STATUS.COMPLETED },
        dueDate: { $gte: now, $lte: next48Hours },
      })
        .limit(20)
        .lean(),
      Event.find({
        date: { $gte: now, $lte: next48Hours },
      })
        .limit(20)
        .lean(),
    ]);

    for (const task of upcomingTasks) {
      const wedding = await Wedding.findById(task.weddingId).select('coupleUserId').lean();
      const recipientId = task.assignedTo || wedding?.coupleUserId;
      if (recipientId) {
        await createNotification({
          recipientId,
          type: 'TASK_REMINDER',
          title: 'Upcoming Task Deadline',
          message: `Reminder: "${task.title}" is due soon.`,
          link: '/dashboard/tasks',
        });
      }
    }

    for (const ev of upcomingEvents) {
      const wedding = await Wedding.findById(ev.weddingId).select('coupleUserId').lean();
      if (wedding?.coupleUserId) {
        await createNotification({
          recipientId: wedding.coupleUserId,
          type: 'EVENT_REMINDER',
          title: 'Upcoming Wedding Event',
          message: `${ev.title} (${ev.eventType}) is scheduled within 48 hours.`,
          link: '/dashboard/events',
        });
      }
    }
  } catch (err) {
    console.error('[ReminderJob]', err.message);
  }
};

const startReminderJob = () => {
  if (intervalHandle) return;
  // Run once every 12 hours in production/dev
  intervalHandle = setInterval(runReminderCheck, 12 * 60 * 60 * 1000);
};

const stopReminderJob = () => {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
};

module.exports = { startReminderJob, stopReminderJob, runReminderCheck };
