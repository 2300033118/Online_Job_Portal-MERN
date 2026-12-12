const express = require('express');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const { User, ROLES } = require('../models/User');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/validate');
const { getJwtSecret } = require('../utils/jwt');

const router = express.Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Please try again later.' }
});
const devAdminEmail = process.env.DEV_ADMIN_EMAIL || 'admin@gmail.com';
const devAdminPassword = process.env.DEV_ADMIN_PASSWORD;
const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const issueToken = (user) => {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, getJwtSecret(), { expiresIn: '7d' });
};

router.post('/register', asyncHandler(async (req, res) => {
  getJwtSecret();
  const { name, email, password } = req.body || {};
  const role = req.body && req.body.role;
  if (typeof email !== 'string' || !validEmail.test(email.trim())) {
    return res.status(400).json({ success: false, message: 'A valid email is required' });
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return res.status(400).json({ success: false, message: 'Password must be between 8 and 128 characters' });
  }
  if (role !== undefined && role !== ROLES.JOB_SEEKER && role !== ROLES.RECRUITER) {
    return res.status(400).json({ success: false, message: 'Role must be JOB_SEEKER or RECRUITER' });
  }
  if (name !== undefined && (typeof name !== 'string' || name.trim().length > 100)) {
    return res.status(400).json({ success: false, message: 'Name must be 100 characters or fewer' });
  }
  const user = await User.create({
    name: name ? name.trim() : email.split('@')[0],
    email: email.trim().toLowerCase(),
    password,
    role: role || ROLES.JOB_SEEKER
  });
  res.status(201).json({ success: true, data: { user: user.toSafeJSON(), token: issueToken(user) } });
}));

router.post('/login', loginLimiter, asyncHandler(async (req, res) => {
  getJwtSecret();
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (!validEmail.test(normalizedEmail) || normalizedEmail.length > 254 || password.length > 128) {
    return res.status(400).json({ success: false, message: 'Invalid email or password format' });
  }
  if (normalizedEmail === devAdminEmail) {
    if (process.env.NODE_ENV === 'production' || !devAdminPassword || password !== devAdminPassword) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    let user = await User.findOne({ email: devAdminEmail }).select('+password');
    if (!user) {
      try {
        user = await User.create({
          name: 'Development Admin',
          email: devAdminEmail,
          password: devAdminPassword,
          role: ROLES.ADMIN
        });
      } catch (error) {
        if (error.code !== 11000) throw error;
        user = await User.findOne({ email: devAdminEmail }).select('+password');
      }
    }
    if (!user || user.role !== ROLES.ADMIN || !(await user.comparePassword(devAdminPassword))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    return res.json({ success: true, data: { user: user.toSafeJSON(), token: issueToken(user) } });
  }
  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }
  res.json({ success: true, data: { user: user.toSafeJSON(), token: issueToken(user) } });
}));

router.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, data: { user: req.user.toSafeJSON() } });
});

module.exports = router;
