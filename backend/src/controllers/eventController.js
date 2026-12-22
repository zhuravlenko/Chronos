const Calendar = require('../models/Calendar');
const Event = require('../models/Event');
const EventParticipant = require('../models/EventParticipants');
const User = require('../models/User'); 
const {checkEventRights, checkCalendarRights} =  require('../utils/checkRights');
const { sendEventInviteEmail } = require('../utils/mail');
const jwt = require('jsonwebtoken');

const ALLOWED_CATEGORIES = ['arrangement', 'reminder', 'task'];

exports.createEvent = async (req, res) => {
    try {
        const userId = req.user.userId;
        const calId = req.params.cal_id;

        const access = await checkCalendarRights(calId, userId, { allowMain: true });
        if (!access.allowed) return res.status(access.status).json({ message: access.message });
        const cal = access.calendar;

        const { title, description, category, start, end, isAllDay} = req.body;
        if (!title || !title.trim() || !category || !start) return res.status(400).json({ message: 'Title, category and starting time are required' });
        if (!ALLOWED_CATEGORIES.includes(category)) return res.status(400).json({message: 'The only allowed event categories are: arrangement, task and reminder.'});
        const parsedStart = new Date(start);
        if (Number.isNaN(parsedStart.getTime())) return res.status(400).json({ message: 'Invalid starting time provided' });
        let parsedEnd;
        if (end !== undefined && end !== null && end !== '') {
            parsedEnd = new Date(end);
            if (Number.isNaN(parsedEnd.getTime())) return res.status(400).json({ message: 'Invalid ending time provided' });
            if (parsedEnd < parsedStart) return res.status(400).json({ message: 'End time cannot be earlier than start time' });
        }

        const newEvent = await Event.create({
            title: title.trim(),
            description: description ? description.trim() : undefined,
            calendar: cal._id,
            creator: userId,
            category,
            start: parsedStart,
            end: parsedEnd,
            isAllDay: Boolean(isAllDay),
            color: req.body.color || '#141414'
        });
        await EventParticipant.create({
            event: newEvent._id,
            user: userId,
            status: 'accepted',
        });
        return res.status(201).json({
            message: 'New event created successfully',
            event: newEvent,
        });
    } catch (error) {
        console.error('Error in createEvent:', error);
        return res.status(500).json({ message: 'Failed to create event' });
    }
};

exports.updateEvent = async (req, res) => {
    try {
        const userId = req.user.userId;
        const eventId = req.params.event_id;
        
        const access = await checkEventRights(eventId, userId);
        if (!access.allowed) 
            return res.status(access.status).json({ message: access.message });
        const event = access.event;

        const cal = await Calendar.findById(event.calendar);
        const isCalOwner = cal.owner.toString() === userId;
        const isEventCreator = event.creator.toString() === userId;
        
        if (!isCalOwner && !isEventCreator) {
            return res.status(403).json({ message: 'You can only edit your own events' });
        }

        const {
            title,
            description,
            category,
            start,
            end,
            isAllDay,
            isDone,
            color
        } = req.body;

        if (title !== undefined) {
            const trimmedTitle = title.trim();
            if (!trimmedTitle) return res.status(400).json({ message: 'Title cannot be empty' });
            event.title = trimmedTitle;
        }
        if (description !== undefined) event.description = description ? description.trim() : '';
        if (category !== undefined) {
            if (!ALLOWED_CATEGORIES.includes(category)) return res.status(400).json({message: 'The only allowed event categories are: arrangement, task and reminder.'});
            event.category = category;
        }

        if (color !== undefined) event.color = color;

        let nextStart = event.start;
        if (start !== undefined) {
            const parsedStart = new Date(start);
            if (Number.isNaN(parsedStart.getTime())) return res.status(400).json({ message: 'Invalid starting time provided' });
            nextStart = parsedStart;
        }
        let nextEnd = event.end;
        if (end !== undefined) {
            if (end === null || end === '') {
                nextEnd = undefined;
            } else {
                const parsedEnd = new Date(end);
                if (Number.isNaN(parsedEnd.getTime())) return res.status(400).json({ message: 'Invalid ending time provided' });                
                nextEnd = parsedEnd;
            }
        }
        if (nextEnd && nextEnd < nextStart) return res.status(400).json({ message: 'End time cannot be earlier than start time' });

        if (nextStart.getTime() !== event.start.getTime()) {
            event.isReminded = false;
            event.is15Reminded = false;
        }
        event.start = nextStart;
        event.end = nextEnd;

        if (isAllDay !== undefined) event.isAllDay = Boolean(isAllDay);
        if (isDone !== undefined) event.isDone = Boolean(isDone);
        
        await event.save();
        return res.status(200).json({
            message: 'Event updated successfully',
            event
        });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid event ID format' });
        }
        console.error('Error in updateEvent:', error);
        return res.status(500).json({ message: 'Failed to update event' });
    }
};

exports.deleteEvent = async (req, res) => {
    try {
        const userId = req.user.userId;
        const eventId = req.params.event_id;
        const access = await checkEventRights(eventId, userId);
        if (!access.allowed) return res.status(access.status).json({ message: access.message });
        const event = access.event;

        const cal = await Calendar.findById(event.calendar);
        const isCalOwner = cal.owner.toString() === userId;
        const isEventCreator = event.creator.toString() === userId;
        
        if (!isCalOwner && !isEventCreator) {
            return res.status(403).json({ message: 'You can only delete your own events' });
        }

        await Promise.all([
            Event.findByIdAndDelete(event._id),
            EventParticipant.deleteMany({ event: event._id })
        ]);

        return res.status(200).json({
            message: 'Event deleted successfully'
        });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid event ID format' });
        }
        console.error('Error in deleteEvent:', error);
        return res.status(500).json({ message: 'Failed to delete event' });
    }
};

exports.getEventParticipants = async (req, res) => {
    try {
        const eventId = req.params.event_id;
        const event = await Event.findById(eventId);
        if (!event) return res.status(404).json({ message: 'Event not found' });
        const participants = await EventParticipant.find({ event: eventId }).populate('user', 'name email avatarUrl');
        return res.status(200).json(participants);
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid event ID format' });
        console.error('Error in getEventParticipants:', error);
        return res.status(500).json({ message: 'Failed to load event participants' });
    }
};


exports.inviteToEvent = async (req, res) => {
    try {
        const userId = req.user.userId;
        const eventId = req.params.event_id;
        const { email } = req.body;
        const access = await checkEventRights(eventId, userId);
        if (!access.allowed) return res.status(access.status).json({ message: access.message });
        const event = access.event;
        if (!email || !email.trim()) return res.status(400).json({ message: 'User email is required' });
        const [targetUser, inviter] = await Promise.all([
            User.findOne({ email: email.trim().toLowerCase() }),
            User.findById(userId).select('name email')
        ]);
        if (!targetUser) return res.status(404).json({ message: 'User with this email not found' });
        if (targetUser._id.toString() === userId) return res.status(400).json({ message: 'You cannot invite yourself' });
        const existingParticipant = await EventParticipant.findOne({
            event: event._id,
            user: targetUser._id
        });
        if (existingParticipant) {
            if (existingParticipant.status === 'accepted') return res.status(409).json({ message: 'User is already participating in this event' });
            if (existingParticipant.status === 'pending') return res.status(409).json({ message: 'Invitation has already been sent to this user' });
            existingParticipant.status = 'pending';
            await existingParticipant.save();
        } else {
            await EventParticipant.create({
                event: event._id,
                user: targetUser._id,
                status: 'pending'
            });
        }
        const { inviteToken, inviteLink } = await sendEventInviteEmail({
            toEmail: targetUser.email,
            inviterName: inviter?.name || inviter?.email || 'A Chronos user',
            event,
            userId: targetUser._id
        });
        return res.status(200).json({
            message: `Event invitation sent to ${targetUser.email}`,
            inviteToken,
            inviteLink
        });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid event ID format' });
        }
        console.error('Error in inviteToEvent:', error);
        return res.status(500).json({ message: 'Failed to send event invitation' });
    }
};

exports.respondToEventInvite = async (req, res) => {
    try {
        const { token } = req.params;
        const { action, targetCalendarId } = req.body;
        if (!['accept', 'decline'].includes(action)) return res.status(400).json({ message: 'Action must be "accept" or "decline"' });
        let eventId = req.params.event_id;
        let targetUserId = req.user?.userId;
        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                if (decoded.type !== 'event_invite') return res.status(400).json({ message: 'Invalid token type' });
                eventId = decoded.eventId;
                targetUserId = decoded.userId;
            } catch (jwtErr) {
                return res.status(400).json({ message: 'Invitation link is invalid or has expired' });
            }
        }
        if (!eventId || !targetUserId) return res.status(400).json({ message: 'Event ID and user authentication are required' });
        const participant = await EventParticipant.findOne({
            event: eventId,
            user: targetUserId
        }).populate('event', 'title start end category');
        if (!participant) return res.status(404).json({ message: 'Event invitation not found' });
        if (!participant.event) {
            await EventParticipant.findByIdAndDelete(participant._id);
            return res.status(404).json({ message: 'Event no longer exists' });
        }
        if (participant.status !== 'pending') return res.status(400).json({ message: `Invitation has already been ${participant.status}` });
        if (action === 'accept') {
            if (!targetCalendarId) return res.status(400).json({ message: 'Target calendar is required to accept an event' });
            const access = await checkCalendarRights(targetCalendarId, targetUserId, { allowMain: true });
            if (!access.allowed) return res.status(403).json({ message: 'You do not have access to the selected calendar' });
            participant.status = 'accepted';
            participant.targetCalendar = targetCalendarId;
        } else {
            participant.status = 'declined';
        }
        await participant.save();
        return res.status(200).json({
            message: `Event invitation ${participant.status}`,
            event: participant.event,
            status: participant.status
        });
    } catch (error) {
        console.error('Error in respondToEventInvite:', error);
        return res.status(500).json({ message: 'Failed to respond to event invitation' });
    }
};

exports.getEventInviteDetails = async (req, res) => {
    try {
        const { token } = req.params;
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.type !== 'event_invite') return res.status(400).json({ message: 'Invalid token type' });
        const participant = await EventParticipant.findOne({
            event: decoded.eventId,
            user: decoded.userId,
            status: 'pending'
        }).populate({
            path: 'event',
            select: 'title description category creator start',
            populate: { path: 'creator', select: 'name email' }
        });
        if (!participant || !participant.event) return res.status(404).json({ message: 'Invitation not found or already processed' });
        return res.status(200).json({
            targetName: participant.event.title,
            targetDescription: participant.event.description,
            targetCategory: participant.event.category,
            inviterName: participant.event.creator.name || participant.event.creator.email,
            start: participant.event.start,
        });
    } catch (error) {
        return res.status(400).json({ message: 'Invitation link is invalid or has expired' });
    }
};