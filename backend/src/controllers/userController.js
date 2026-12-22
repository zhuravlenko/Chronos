const fs = require('node:fs');
const path = require('node:path');
const Calendar = require('../models/Calendar');
const EventParticipant = require('../models/EventParticipants');
const CalendarMember = require('../models/CalendarMember');
const Event = require('../models/Event');
const User = require('../models/User');
const { isValidRegion, regionList } = require('../utils/regions');

exports.getOwnProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-passwordHash');
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json(user);
  } catch (error) {
    console.error('Error in getProfile:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { userId } = req.user;
    const {
      name, email, region, telegram, discord, linkedin,
    } = req.body;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (email !== undefined) {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail) {
        return res.status(400).json({ message: 'Email cant be empty' });
      }
      if (normalizedEmail !== user.email) {
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
          return res.status(409).json({ message: 'This email is already taken' });
        }
        user.email = normalizedEmail;
        user.isEmailConfirmed = false;
      }
    }
    if (name !== undefined) {
      const trimmedName = name.trim();
      if (!trimmedName) {
        return res.status(400).json({ message: 'Login cant be empty' });
      }
      user.name = trimmedName;
    }
    if (region !== undefined) {
      if (region === null || region === '') {
        user.region = undefined;
      } else {
        const normalizedRegion = region.trim().toUpperCase();
        if (!isValidRegion(normalizedRegion)) {
          return res.status(400).json({
            message: `Invalid region code: ${region}`,
            availableRegions: regionList(),
          });
        }
        user.region = normalizedRegion;
      }
    }

    if (telegram !== undefined) user.telegram = telegram.trim();
    if (discord !== undefined) user.discord = discord.trim();
    if (linkedin !== undefined) user.linkedin = linkedin.trim();

    await user.save();
    const userResponse = user.toObject();
    delete userResponse.passwordHash;
    return res.json({
      message: 'Profile updated successfully',
      user: userResponse,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Users with this data already exists' });
    }
    console.error('Error in updateProfile:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const user = await User.findById(req.user.userId);

    if (user.avatarUrl) {
      const oldFileName = user.avatarUrl.split('/').pop();
      const oldFilePath = path.join(__dirname, '../../uploads', oldFileName);

      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
      }
    }

    const avatarUrl = `http://localhost:8000/uploads/${req.file.filename}`;
    user.avatarUrl = avatarUrl;
    await user.save();

    return res.status(200).json({ message: 'Avatar uploaded successfully', avatarUrl });
  } catch (error) {
    console.error('Error in uploadAvatar:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

exports.removeAvatar = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (user.avatarUrl) {
      const oldFileName = user.avatarUrl.split('/').pop();
      const oldFilePath = path.join(__dirname, '../../uploads', oldFileName);

      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
      }

      user.avatarUrl = '';
      await user.save();
    }

    return res.status(200).json({ message: 'Avatar removed' });
  } catch (error) {
    console.error('Error in removeAvatar:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

exports.deleteProfile = async (req, res) => {
  try {
    const { userId } = req.user;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.avatarUrl) {
      const oldFileName = user.avatarUrl.split('/').pop();
      const oldFilePath = path.join(__dirname, '../../uploads', oldFileName);
      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
      }
    }

    const ownedCalendars = await Calendar.find({ owner: userId }).select('_id');
    const ownedCalendarIds = ownedCalendars.map((c) => c._id);

    if (ownedCalendarIds.length > 0) {
      await Event.deleteMany({ calendar: { $in: ownedCalendarIds } });
      await CalendarMember.deleteMany({ calendar: { $in: ownedCalendarIds } });
      await Calendar.deleteMany({ owner: userId });
    }

    await Event.deleteMany({
      creator: userId,
      calendar: { $nin: ownedCalendarIds },
    });

    await CalendarMember.deleteMany({ user: userId });

    await EventParticipant.deleteMany({ user: userId });

    await User.findByIdAndDelete(userId);

    return res.json({ message: 'Account and all related data deleted successfully' });
  } catch (error) {
    console.error('Error in deleteProfile:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

exports.getAvailableRegions = async (req, res) => res.json(regionList());

exports.getNationalHolidays = async (req, res) => {
  try {
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();
    if (year < 1970 || year > 2100) {
      return res.status(400).json({ message: 'Invalid year provided' });
    }
    let regionCode = req.query.region ? req.query.region.trim().toUpperCase() : null;
    if (!regionCode) {
      const user = await User.findById(req.user.userId).select('region');
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      regionCode = user.region;
    }

    if (!regionCode) {
      return res.status(400).json({
        message: 'Region isnt set in the profile and not provided in query',
      });
    }

    if (!isValidRegion(regionCode)) {
      return res.status(400).json({
        message: `Unsupported region code: ${regionCode}`,
      });
    }

    const apiUrl = `https://date.nager.at/api/v3/PublicHolidays/${year}/${regionCode}`;
    const response = await fetch(apiUrl);

    if (response.status === 204) {
      return res.json({ year, region: regionCode, holidays: [] });
    }

    if (!response.ok) {
      return res.status(response.status).json({
        message: `Nager.Date API responsed with an error (Status: ${response.status})`,
      });
    }

    const holidays = await response.json();
    return res.json({
      year,
      region: regionCode,
      count: holidays.length,
      holidays,
    });
  } catch (error) {
    console.error('Error in getNationalHolidays:', error);
    return res.status(500).json({ message: 'Failed to load holiday calendar' });
  }
};

exports.getUsersCalendars = async (req, res) => {
  try {
    const { userId } = req.user;
    const memberships = await CalendarMember.find({
      user: userId,
      status: 'accepted',
    }).populate('calendar');
    const calendars = memberships
      .filter((m) => m.calendar)
      .map((m) => ({
        ...m.calendar.toObject(),
        color: m.color || m.calendar.color,
        role: m.role,
        isHidden: m.isHidden,
      }));
    return res.status(200).json(calendars);
  } catch (error) {
    console.error('Error in getUsersCalendars:', error);
    return res.status(500).json({ message: 'Failed to load calendars' });
  }
};

exports.getUsersEvents = async (req, res) => {
  try {
    const { userId } = req.user;
    const acceptedMemberships = await CalendarMember.find({
      user: userId,
      status: 'accepted',
    }).select('calendar');
    const calendarIds = acceptedMemberships.map((m) => m.calendar);
    const ownedCalendars = await Calendar.find({ owner: userId }).select('_id');
    const ownedCalendarIds = ownedCalendars.map((c) => c._id);
    const allCalendarIds = [...new Set([...calendarIds, ...ownedCalendarIds])];
    const participations = await EventParticipant.find({
      user: userId,
      status: 'accepted',
    }).select('event');
    const eventIds = participations.map((p) => p.event);
    const events = await Event.find({
      $or: [
        { creator: userId },
        { calendar: { $in: allCalendarIds } },
        { _id: { $in: eventIds } },
      ],
    }).sort({ start: 1 });
    return res.status(200).json(events);
  } catch (error) {
    console.error('Error in getUsersEvents:', error);
    return res.status(500).json({ message: 'Failed to load events' });
  }
};

exports.getPublicProfile = async (req, res) => {
  try {
    const currentUserId = req.user.userId;
    const targetUserId = req.params.user_id;
    const targetUser = await User.findById(targetUserId)
      .select('name email avatarUrl region createdAt created_at telegram discord linkedin');
    if (!targetUser) return res.status(404).json({ message: 'User not found' });
    const [myMemberships, targetMemberships, myOwned, targetOwned] = await Promise.all([
      CalendarMember.find({ user: currentUserId, status: 'accepted' }).select('calendar'),
      CalendarMember.find({ user: targetUserId, status: 'accepted' }).select('calendar'),
      Calendar.find({ owner: currentUserId }).select('_id'),
      Calendar.find({ owner: targetUserId }).select('_id'),
    ]);
    const myCalIds = new Set([
      ...myMemberships.map((m) => m.calendar.toString()),
      ...myOwned.map((c) => c._id.toString()),
    ]);
    const targetCalIds = [
      ...targetMemberships.map((m) => m.calendar.toString()),
      ...targetOwned.map((c) => c._id.toString()),
    ];
    const sharedCalendarIds = [...new Set(targetCalIds.filter((id) => myCalIds.has(id)))];
    const [myParts, targetParts, myCreated, targetCreated] = await Promise.all([
      EventParticipant.find({ user: currentUserId, status: 'accepted' }).select('event'),
      EventParticipant.find({ user: targetUserId, status: 'accepted' }).select('event'),
      Event.find({ creator: currentUserId }).select('_id'),
      Event.find({ creator: targetUserId }).select('_id'),
    ]);
    const myEventIds = new Set([
      ...myParts.map((p) => p.event.toString()),
      ...myCreated.map((e) => e._id.toString()),
    ]);
    const targetEventIds = [
      ...targetParts.map((p) => p.event.toString()),
      ...targetCreated.map((e) => e._id.toString()),
    ];
    const sharedDirectEventIds = [...new Set(targetEventIds.filter((id) => myEventIds.has(id)))];
    const sharedEvents = await Event.find({
      $or: [
        { calendar: { $in: sharedCalendarIds } },
        { _id: { $in: sharedDirectEventIds } },
      ],
    })
      .populate('calendar', 'name color')
      .sort({ start: 1 });

    return res.status(200).json({
      user: targetUser,
      sharedEvents,
    });
  } catch (error) {
    if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid user ID format' });
    console.error('Error in getPublicProfile:', error);
    return res.status(500).json({ message: 'Failed to load user profile' });
  }
};
