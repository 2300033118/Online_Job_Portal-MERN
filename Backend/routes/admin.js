const express = require('express');
const { User, ROLES } = require('../models/User');
const { Job } = require('../models/Job');
const { requireAuth, allowRoles } = require('../middleware/auth');
const { validateId, asyncHandler } = require('../middleware/validate');
const { deleteJobApplications } = require('../utils/applicationFiles');

const router = express.Router();
const validRoles = Object.values(ROLES);

router.use(requireAuth, allowRoles(ROLES.ADMIN));

router.get('/users', asyncHandler(async (req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: { users } });
}));

router.patch('/users/:id/role', validateId('id'), asyncHandler(async (req, res) => {
  const role = req.body && req.body.role;
  if (!validRoles.includes(role)) {
    return res.status(400).json({ success: false, message: 'Invalid role' });
  }
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  user.role = role;
  await user.save();
  res.json({ success: true, data: { user: user.toSafeJSON() } });
}));

router.delete('/jobs/:id', validateId('id'), asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
  await deleteJobApplications(job._id);
  await job.deleteOne();
  res.json({ success: true, data: { message: 'Job deleted' } });
}));

module.exports = router;
