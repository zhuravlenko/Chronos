const mongoose = require('mongoose');
const Calendar = require('../models/Calendar');
const CalendarMember = require('../models/CalendarMember');
const Event = require('../models/Event');

async function checkCalendarRights(calId, userId, { allowMain = false } = {}) {
  if (!mongoose.Types.ObjectId.isValid(calId) || !mongoose.Types.ObjectId.isValid(userId)) {
    return { allowed: false, status: 400, message: 'Invalid ID formats' };
  }
  const cal = await Calendar.findById(calId);
  if (!cal) return { allowed: false, status: 404, message: 'Calendar not found' };
  if (!allowMain && cal.isMain) return { allowed: false, status: 403, message: 'Cannot modify system calendar' };
  if (cal.owner.toString() === userId) return { allowed: true, calendar: cal };
  const member = await CalendarMember.findOne({
    calendar: cal._id,
    user: userId,
    role: { $in: ['owner', 'editor'] },
  });
  if (!member) return { allowed: false, status: 403, message: 'You do not have enough rights for this calendar' };
  return { allowed: true, calendar: cal };
}

async function checkEventRights(eventId, userId) {
  if (!mongoose.Types.ObjectId.isValid(eventId) || !mongoose.Types.ObjectId.isValid(userId)) {
    return { allowed: false, status: 400, message: 'Invalid ID formats' };
  }
  const event = await Event.findById(eventId);
  if (!event) return { allowed: false, status: 404, message: 'Event not found' };
  if (event.creator.toString() === userId) return { allowed: true, event };
  const calCheck = await checkCalendarRights(event.calendar, userId, { allowMain: true });
  if (!calCheck.allowed) {
    return { allowed: false, status: 403, message: 'You do not have enough rights for this event' };
  }
  return { allowed: true, event };
}

module.exports = {
  checkCalendarRights,
  checkEventRights,
};
