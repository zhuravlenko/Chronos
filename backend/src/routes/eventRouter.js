const express = require('express');

const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const eventController = require('../controllers/eventController.js');

router.get('/invites/:token', eventController.getEventInviteDetails);
router.post('/invites/:token/respond', eventController.respondToEventInvite);

router.use(authMiddleware);

router.patch('/:event_id', eventController.updateEvent);
router.delete('/:event_id', eventController.deleteEvent);
router.get('/:event_id/participants', eventController.getEventParticipants);

router.post('/:event_id/invite', eventController.inviteToEvent);
router.patch('/:event_id/respond', eventController.respondToEventInvite);

module.exports = router;
