const jwt = require('jsonwebtoken');
const TokenBlacklist = require('../models/TokenBlacklist.js');

module.exports = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'No token given' });
  }

  const headerPart = authHeader.split(' ')[0];
  const token = authHeader.split(' ')[1];
  if (headerPart !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'No token given' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.type !== 'access') {
      return res.status(401).json({ error: 'Invalid/expired token' });
    }

    // user who already logged out
    const isBlocked = await TokenBlacklist.exists({ token });
    if (isBlocked) {
      return res.status(401).json({ error: 'Session ended, log in again' });
    }

    req.user = decoded;
    req.token = token;
    return next();
  } catch (error) {
    console.error(error);
    return res.status(401).json({ error: 'Invalid/expired token' });
  }
};
