const Calendar = require('../models/Calendar');
const Event = require('../models/Event');
const CalendarMember = require('../models/CalendarMember');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const EventParticipant = require('../models/EventParticipants');
const { checkCalendarRights } = require('../utils/checkRights');
const { sendCalendarInviteEmail } = require('../utils/mail');

function isValidHexColor(str) {
    const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
    return hexRegex.test(str);
}

exports.createCalendar = async (req, res) => {
    try {
        const userId = req.user.userId;
        const name = req.body.name;
        if (!name)
            return res.status(400).json({ mesasge: "Name is required" });
        const description = req.body.description;
        const color = req.body.color;
        const exists = await Calendar.find({ owner: userId, name: name.trim() });
        if (!color)
            return res.status(400).json({ message: "Color is reuired" });
        if (!isValidHexColor(color))
            return res.status(400).json({ message: "Color has to be in a valid hex code format" });
        if (exists.length > 0)
            return res.status(400).json({ message: 'Calendar with such name already exists' });
        const cal = await Calendar.create({
            name: name.trim(),
            description: description,
            owner: userId,
            color: color
        });
        if (!cal) throw new Error('Calendar wasnt saved successfully for whatever reason');
        const newCalMember = await CalendarMember.create({
            calendar: cal._id,
            user: userId,
            role: 'owner',
            status: 'accepted',
            color: color,
            isHidden: false
        });
        return res.status(201).json({
            message: 'Calendar created successfully!',
            calendar: cal,
            calendarMember: newCalMember
        });
    }
    catch (error) {
        console.error('Error in createCalendar:', error);
        return res.status(500).json({ message: 'Failed to create calendar' });
    }
}

exports.updateCalendar = async (req, res) => {
    try {
        const userId = req.user.userId;
        const calId = req.params.cal_id;
        const access = await checkCalendarRights(calId, userId);
        if (!access.allowed) return res.status(access.status).json({ message: access.message });
        const cal = access.calendar;
        const { name, description, color, isHidden } = req.body;
        if (name !== undefined) {
            const trimmedName = name.trim();
            if (!trimmedName) return res.status(400).json({ message: 'The name cannot be empty' });
            if (trimmedName !== cal.name) {
                const nameConflict = await Calendar.findOne({
                    owner: cal.owner,
                    name: trimmedName,
                    _id: { $ne: cal._id }
                });
                if (nameConflict) return res.status(409).json({ message: 'A calendar with this name already exists' });
                cal.name = trimmedName;
            }
        }
        if (description !== undefined) cal.description = description.trim();
        if (color !== undefined) {
            const trimmedColor = color.trim();
            if (!isValidHexColor(trimmedColor)) return res.status(400).json({ message: 'Invalid hex color code' });
            cal.color = trimmedColor;

            await CalendarMember.updateMany(
                { calendar: cal._id },
                { $set: { color: trimmedColor } }
            );
        }

        if (isHidden !== undefined) {
            await CalendarMember.updateOne(
                { calendar: cal._id, user: userId },
                { $set: { isHidden: Boolean(isHidden) } }
            );
        }

        await cal.save();
        return res.status(200).json({
            message: 'Calendar updated successfully',
            calendar: cal
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'A calendar with this name already exists' });
        }
        console.error('Error in updateCalendar:', error);
        return res.status(500).json({ message: 'Failed to update calendar' });
    }
};

exports.deleteCalendar = async (req, res) => {
    try {
        const userId = req.user.userId;
        const calId = req.params.cal_id;
        const access = await checkCalendarRights(calId, userId);
        if (!access.allowed) return res.status(access.status).json({ message: access.message });
        const cal = access.calendar;
        if (cal.owner.toString() !== userId) {
            return res.status(403).json({ message: 'Only the owner can delete the calendar' });
        }
        if (cal.isMain) {
            return res.status(403).json({ message: 'Cannot delete Main calendar' });
        }
        await Calendar.findByIdAndDelete(cal._id);
        await Promise.all([
            Event.deleteMany({ calendar: cal._id }),
            CalendarMember.deleteMany({ calendar: cal._id })
        ]);
        return res.status(200).json({
            message: 'Calendar and all associated events deleted successfully'
        });
    } catch (error) {
        console.error('Error in deleteCalendar:', error);
        return res.status(500).json({ message: 'Failed to delete calendar' });
    }
};

exports.getCalendarEvents = async (req, res) => {
    try {
        const userId = req.user.userId;
        const calId = req.params.cal_id;
        const cal = await Calendar.findById(calId);
        if (!cal) return res.status(404).json({ message: 'Calendar not found' });
        const isMember = cal.owner.toString() === userId || Boolean(await CalendarMember.exists({ calendar: cal._id, user: userId }));
        if (!isMember) return res.status(403).json({ message: 'Access denied to this calendar' });
        const participations = await EventParticipant.find({
            targetCalendar: cal._id,
            status: 'accepted'
        }).select('event');
        const invitedEventIds = participations.map(p => p.event);
        const events = await Event.find({
            $or: [
                { calendar: cal._id },
                { _id: { $in: invitedEventIds } }
            ]
        }).sort({ start: 1 });

        return res.status(200).json(events);
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid calendar ID format' });
        console.error('Error in getCalendarEvents:', error);
        return res.status(500).json({ message: 'Failed to load calendar events' });
    }
};

exports.inviteToCalendar = async (req, res) => {
    try {
        const userId = req.user.userId;
        const calId = req.params.cal_id;
        const { email, role = 'viewer' } = req.body;
        const access = await checkCalendarRights(calId, userId);
        if (!access.allowed) return res.status(access.status).json({ message: access.message });
        const cal = access.calendar;
        if (!email || !email.trim()) return res.status(400).json({ message: 'User email is required' });
        const allowedRoles = ['editor', 'viewer'];
        if (!allowedRoles.includes(role)) return res.status(400).json({ message: 'Role must be either "editor" or "viewer"' });
        const targetUser = await User.findOne({ email: email.trim().toLowerCase() });
        if (!targetUser) return res.status(404).json({ message: 'User with this email not found' });
        if (targetUser._id.toString() === userId) return res.status(400).json({ message: 'You cannot invite yourself' });
        const existingMember = await CalendarMember.findOne({
            calendar: cal._id,
            user: targetUser._id
        });
        if (existingMember) {
            if (existingMember.status === 'accepted') return res.status(409).json({ message: 'User is already a member of this calendar' });
            if (existingMember.status === 'pending') return res.status(409).json({ message: 'Invitation has already been sent to this user' });
            existingMember.status = 'pending';
            existingMember.role = role;
            await existingMember.save();
        } else {
            await CalendarMember.create({
                calendar: cal._id,
                user: targetUser._id,
                role,
                status: 'pending',
                color: cal.color || '#141414'
            });
        }
        const inviter = await User.findById(userId).select('name email');
        const { inviteToken, inviteLink } = await sendCalendarInviteEmail({
            toEmail: targetUser.email,
            inviterName: inviter?.name || inviter?.email || 'A Chronos user',
            calendar: cal,
            userId: targetUser._id,
            role
        });
        return res.status(200).json({
            message: `Invitation sent to ${targetUser.email}`,
            inviteToken,
            inviteLink
        });
    } catch (error) {
        console.error('Error in inviteToCalendar:', error);
        return res.status(500).json({ message: 'Failed to send calendar invitation' });
    }
};

exports.respondToCalendarInvite = async (req, res) => {
    try {
        const { token } = req.params;
        const { action } = req.body;
        if (!['accept', 'decline'].includes(action)) return res.status(400).json({ message: 'Action must be "accept" or "decline"' });
        let calendarId = req.params.cal_id;
        let targetUserId = req.user?.userId;
        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                if (decoded.type !== 'calendar_invite') {
                    return res.status(400).json({ message: 'Invalid invite token' });
                }
                calendarId = decoded.calendarId;
                targetUserId = decoded.userId;
            } catch (jwtErr) {
                return res.status(400).json({ message: 'Invitation link is invalid or has expired' });
            }
        }
        if (!calendarId || !targetUserId)
            return res.status(400).json({ message: 'Calendar ID and user authentication are required' });

        const membership = await CalendarMember.findOne({
            calendar: calendarId,
            user: targetUserId
        }).populate('calendar', 'name color description');
        if (!membership) return res.status(404).json({ message: 'Invitation not found' });
        if (!membership.calendar) {
            await CalendarMember.findByIdAndDelete(membership._id);
            return res.status(404).json({ message: 'Calendar no longer exists' });
        }
        if (membership.status !== 'pending')
            return res.status(400).json({ message: `Invitation has already been ${membership.status}` });

        if (action === 'accept') {
            membership.status = 'accepted';
            await membership.save();
            return res.status(200).json({
                message: 'Calendar invitation accepted',
                calendar: membership.calendar,
                role: membership.role
            });
        } else {
            membership.status = 'declined';
            await membership.save();
            return res.status(200).json({ message: 'Calendar invitation declined' });
        }
    } catch (error) {
        console.error('Error in respondToCalendarInvite:', error);
        return res.status(500).json({ message: 'Failed to respond to calendar invitation' });
    }
};

exports.getCalendarInviteDetails = async (req, res) => {
    try {
        const { token } = req.params;
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.type !== 'calendar_invite') {
            return res.status(400).json({ message: 'Invalid invite token' });
        }
        const membership = await CalendarMember.findOne({
            calendar: decoded.calendarId,
            user: decoded.userId,
            status: 'pending'
        }).populate({
            path: 'calendar',
            select: 'name owner',
            populate: { path: 'owner', select: 'name email' }
        });
        if (!membership || !membership.calendar) return res.status(404).json({ message: 'Invitation not found or already processed' });
        return res.status(200).json({
            targetName: membership.calendar.name,
            inviterName: membership.calendar.owner.name || membership.calendar.owner.email,
            role: membership.role
        });
    } catch (error) {
        return res.status(400).json({ message: 'Invitation link is invalid or has expired' });
    }
};

exports.getCalendarMembers = async (req, res) => {
    try {
        const userId = req.user.userId;
        const calId = req.params.cal_id;
        const cal = await Calendar.findById(calId);
        // check cal exist
        if (!cal)
            return res.status(404).json({ message: 'Calendar not found' });
        // check if user is owner or member
        const isMember = cal.owner.toString() === userId
            || Boolean(await CalendarMember.exists({ calendar: cal._id, user: userId, status: 'accepted' }));
        if (!isMember)
            return res.status(403).json({ message: 'Access denied to this calendar' });

        const members = await CalendarMember.find({ calendar: calId }).populate('user', 'name email avatarUrl');
        return res.status(200).json(members);
    } catch (error) {
        if (error.name === 'CastError')
            return res.status(400).json({ message: 'Invalid calendar ID format' });
        console.error('Error in getCalendarMembers:', error);
        return res.status(500).json({ message: 'Failed to fetch calendar members' });
    }
};

exports.removeCalendarMember = async (req, res) => {
    try {
        const userId = req.user.userId;
        const calId = req.params.cal_id;
        const memberId = req.params.member_id;
        const cal = await Calendar.findById(calId);
        if (!cal)
            return res.status(404).json({ message: 'Calendar not found' });

        const isOwner = cal.owner.toString() === userId;
        const isSelf = memberId === userId;
        const targetMember = await CalendarMember.findOne({ calendar: calId, user: memberId });

        if (!targetMember) return res.status(404).json({ message: 'Member not found' });

        if (!isOwner && !isSelf)
            return res.status(403).json({ message: 'Not enough rights to remove this member' });

        if (cal.owner.toString() === memberId)
            return res.status(400).json({ message: 'Owner cannot be removed from their own calendar' });

        await CalendarMember.findOneAndDelete({ calendar: calId, user: memberId });
        return res.status(200).json({ message: isSelf ? 'You left the calendar' : 'Member removed successfully' });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid ID format' });
        }
        console.error('Error in removeCalendarMember:', error);
        return res.status(500).json({ message: 'Failed to remove member' });
    }
};