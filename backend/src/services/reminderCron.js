const cron = require('node-cron');
const Event = require('../models/Event');
const CalendarMember = require('../models/CalendarMember');
const EventParticipant = require('../models/EventParticipants');
const { sendEventNotificationEmail } = require('../utils/mail');

const PRE_NOTIF_MIN = 15; // notification before start in minutes
const START_NOTIF_MIN = 1;

async function getMails(event) {
  const [members, participants] = await Promise.all([
    CalendarMember.find({ calendar: event.calendar, status: 'accepted' }).populate('user', 'email'),
    EventParticipant.find({ event: event._id, status: 'accepted' }).populate('user', 'email'),
  ]);

  const emails = new Set(); // del duplicates
  if (event.creator?.email) {
    emails.add(event.creator.email);
  }
  [...members, ...participants].forEach((m) => {
    if (m.user?.email) emails.add(m.user.email);
  });
  return [...emails];
}

async function notifyAll(event, kind) {
  const emails = await getMails(event);
  const minutesLeft = Math.max(0, Math.round((event.start - Date.now()) / 60000));

  await Promise.all(
    emails.map(async (toEmail) => {
      try {
        await sendEventNotificationEmail({ toEmail, event, kind, minutesLeft });
      } catch (err) {
        console.error(`[Cron] Failed to send "${kind}" email to ${toEmail}:`, err.message);
      }
    }),
  );
  return emails.length;
}

async function processNotif() {
  const now = new Date();
  const soon = new Date(now.getTime() + PRE_NOTIF_MIN * 60000);
  const startWindow = new Date(now.getTime() - START_NOTIF_MIN * 60000);

  // 15 min - all cats
  const upcoming = await Event.find({
    is15Reminded: { $ne: true },
    isAllDay: { $ne: true },
    start: { $gt: now, $lte: soon },
  }).populate('creator', 'email');

  await Promise.all(
    upcoming.map(async (event) => {
      const count = await notifyAll(event, 'before');
      await Event.updateOne({ _id: event._id }, { $set: { is15Reminded: true } });
      console.log(`[Cron] "${event.title}": starts soon, ${count} recipient(s)`);
    }),
  );

  // at start time - reminders only
  const reminders = await Event.find({
    category: 'reminder',
    isReminded: { $ne: true },
    start: { $gte: startWindow, $lte: now },
  }).populate('creator', 'email');

  await Promise.all(
    reminders.map(async (event) => {
      const count = await notifyAll(event, 'start');
      await Event.updateOne({ _id: event._id }, { $set: { isReminded: true } });
      console.log(`[Cron] "${event.title}": reminder, ${count} recipient(s)`);
    }),
  );
}

function initReminderCron() {
  cron.schedule('* * * * *', async () => {
    try {
      await processNotif();
    } catch (err) {
      console.error('[Cron] Error processing reminders:', err);
    }
  });
}

module.exports = initReminderCron;
