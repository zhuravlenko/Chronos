const express = require('express');

const router = express.Router();
const calendarController = require('../controllers/calendarController.js');
const eventController = require('../controllers/eventController.js');
const authMiddleware = require('../middlewares/auth');

router.get('/invites/:token', calendarController.getCalendarInviteDetails);
router.post('/invites/:token/respond', calendarController.respondToCalendarInvite);

router.use(authMiddleware);

router.post('/', calendarController.createCalendar);
router.patch('/:cal_id', calendarController.updateCalendar);
router.delete('/:cal_id', calendarController.deleteCalendar);

router.post('/:cal_id/invite', calendarController.inviteToCalendar);
router.patch('/:cal_id/respond', calendarController.respondToCalendarInvite);

router.get('/:cal_id/events', calendarController.getCalendarEvents);
router.post('/:cal_id/events', eventController.createEvent);

router.get('/:cal_id/members', calendarController.getCalendarMembers);
router.delete('/:cal_id/members/:member_id', calendarController.removeCalendarMember);

module.exports = router;
