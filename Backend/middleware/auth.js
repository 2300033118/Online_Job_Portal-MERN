const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { User } = require('../models/User');
const { getJwtSecret } = require('../utils/jwt');

const requireAuth = async (req, res, next) => {
  try {
    const header = req.get('authorization') || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) return res.status(401).json({ success: false, message: 'Authentication required' });
    const payload = jwt.verify(match[1], getJwtSecret());
    if (!mongoose.isValidObjectId(payload.sub)) {
      return res.status(401).json({ success: false, message: 'Invalid authentication token' });
    }
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ success: false, message: 'Account no longer exists' });
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication token' });
    }
    next(error);
  }
};

const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'You are not authorized to perform this action' });
  }
  next();
};

module.exports = { requireAuth, allowRoles };
