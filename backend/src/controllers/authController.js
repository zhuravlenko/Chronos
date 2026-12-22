const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const User = require('../models/User.js');
const Calendar = require('../models/Calendar.js');
const CalendarMember = require('../models/CalendarMember.js');
const TokenBlacklist = require('../models/TokenBlacklist.js');
const { sendConfirmEmail, sendResetEmail } = require('../utils/mail.js');
const { REGIONS, regionList } = require('../utils/regions.js');
const {
  normalizeEmail,
  validateRegister,
  validateLogin,
  validateEmail,
  validateNewPassword,
} = require('../utils/validation.js');

// public user data (without password)
function userData(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    region: user.region,
    region_name: REGIONS[user.region] || user.region,
    email_confirmed: user.isEmailConfirmed,
    created_at: user.createdAt,
    telegram: user.telegram,
    discord: user.discord,
    linkedin: user.linkedin,
  };
}

async function createMainCalendar(user) {
  const calendar = await Calendar.create({
    name: 'Main',
    description: `${user.name}'s main calendar`,
    color: '#141414',
    owner: user.id,
    isMain: true,
  });

  await CalendarMember.create({
    calendar: calendar.id,
    user: user.id,
    role: 'owner',
    status: 'accepted',
    color: '#141414',
  });
}

async function trySendConfirm(user) {
  try {
    await sendConfirmEmail(user);
  } catch (error) {
    console.error('Mail error:', error.message);
  }
}

exports.regions = (req, res) => {
  res.json({ regions: regionList() });
};

exports.register = async (req, res) => {
  let user = null;
  try {
    const errors = validateRegister(req.body);
    if (errors) {
      return res.status(400).json({ error: 'Check the fields', errors });
    }

    const { name, region, password } = req.body;
    const email = normalizeEmail(req.body.email);

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        error: 'User with this email already exists',
        errors: { email: 'User with this email already exists' },
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    user = await User.create({
      name: name.trim(),
      email,
      region,
      passwordHash,
    });

    await createMainCalendar(user);
    await trySendConfirm(user);

    return res.status(201).json({
      message: 'Success: User registered. Check inbox to confirm your email',
      user: userData(user),
    });
  } catch (error) {
    if (user) { // main calendar err => delete user
      await Calendar.deleteMany({ owner: user.id }).catch(() => {});
      await CalendarMember.deleteMany({ user: user.id }).catch(() => {});
      await User.deleteOne({ _id: user.id }).catch(() => {});
    }
    console.error(error);
    return res.status(500).json({ error: 'Registration failed, try again later' });
  }
};

exports.confirmEmail = async (req, res) => {
  try {
    const { confirmToken } = req.params;
    // console.log('params:', req.params, 'query:', req.query, 'body:', req.body);
    const decoded = jwt.verify(confirmToken, process.env.JWT_SECRET);
    if (decoded.type !== 'confirm') {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (user.isEmailConfirmed) {
      return res.json({ message: 'Email already confirmed' });
    }

    user.isEmailConfirmed = true;
    await user.save();

    return res.json({ message: 'Success: email confirmed. You can now log in.' });
  } catch (error) {
    console.error(error);
    return res.status(400).json({ error: 'Invalid or expired token' });
  }
};

exports.resendConfirm = async (req, res) => {
  try {
    const errors = validateEmail(req.body);
    if (errors) {
      return res.status(400).json({ error: 'Check the fields', errors });
    }

    const user = await User.findOne({ email: normalizeEmail(req.body.email) });
    if (user && !user.isEmailConfirmed) {
      await sendConfirmEmail(user);
    }

    return res.json({ message: 'If this email is not confirmed yet, we sent a new link' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Could not send the letter, try again later' });
  }
};

exports.login = async (req, res) => {
  try {
    const errors = validateLogin(req.body);
    if (errors) {
      return res.status(400).json({ error: 'Check the fields', errors });
    }

    const user = await User.findOne({ email: normalizeEmail(req.body.email) });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const passMatch = await bcrypt.compare(req.body.password, user.passwordHash);
    if (!passMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!user.isEmailConfirmed) {
      return res.status(403).json({ error: 'Please confirm your email', not_confirmed: true });
    }

    const token = jwt.sign(
      { userId: user.id, type: 'access' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' },
    );

    return res.json({ message: 'Logged in successfully', token, user: userData(user) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Login failed, try again later' });
  }
};

exports.me = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user: userData(user) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Something went wrong' });
  }
};

exports.logout = async (req, res) => {
  try {
    await TokenBlacklist.create({
      userId: req.user.userId,
      token: req.token,
      expiresAt: new Date(req.user.exp * 1000),
    });
    return res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Logout failed' });
  }
};

exports.passwordReset = async (req, res) => {
  try {
    const errors = validateEmail(req.body);
    if (errors) {
      return res.status(400).json({ error: 'Check the fields', errors });
    }

    const user = await User.findOne({ email: normalizeEmail(req.body.email) });
    if (user) {
      await sendResetEmail(user);
    }

    return res.json({ message: 'If this email is registered, reset link was sent to it' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Could not send email, try again later' });
  }
};

exports.passwordResConfirm = async (req, res) => {
  try {
    const errors = validateNewPassword(req.body);
    if (errors) {
      return res.status(400).json({ error: 'Check the fields', errors });
    }

    const { confirmToken } = req.params;
    const payload = jwt.decode(confirmToken);
    const user = payload ? await User.findById(payload.userId) : null;
    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    const decoded = jwt.verify(confirmToken, process.env.JWT_SECRET + user.passwordHash);
    if (decoded.type !== 'reset') {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(req.body.new_password, salt);
    user.isEmailConfirmed = true;
    await user.save();

    return res.json({ message: 'Success: password updated!' });
  } catch (error) {
    console.error(error);
    return res.status(400).json({ error: 'Invalid or expired token' });
  }
};
