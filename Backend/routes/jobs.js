const express = require('express');
const { Job, EMPLOYMENT_TYPES } = require('../models/Job');
const { Application } = require('../models/Application');
const { requireAuth, allowRoles } = require('../middleware/auth');
const { validateId, asyncHandler } = require('../middleware/validate');
const { applicationView, deleteJobApplications } = require('../utils/applicationFiles');

const router = express.Router();
const jobFields = ['title', 'company', 'location', 'description', 'requirements', 'employmentType', 'salary'];
const pickJobFields = (body) => Object.fromEntries(
  jobFields.filter((field) => body[field] !== undefined).map((field) => [field, body[field]])
);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', asyncHandler(async (req, res) => {
  const page = Number.parseInt(req.query.page, 10) || 1;
  const limit = Number.parseInt(req.query.limit, 10) || 10;
  if (page < 1 || limit < 1 || limit > 100) {
    return res.status(400).json({ success: false, message: 'Page must be positive and limit must be between 1 and 100' });
  }
  const filter = {};
  if (req.query.q) {
    if (typeof req.query.q !== 'string' || req.query.q.length > 100) {
      return res.status(400).json({ success: false, message: 'Search query must be 100 characters or fewer' });
    }
    const search = new RegExp(escapeRegex(req.query.q.trim()), 'i');
    filter.$or = [{ title: search }, { company: search }, { description: search }];
  }
  if (req.query.location) {
    if (typeof req.query.location !== 'string' || req.query.location.length > 160) {
      return res.status(400).json({ success: false, message: 'Invalid location filter' });
    }
    filter.location = new RegExp(escapeRegex(req.query.location.trim()), 'i');
  }
  if (req.query.employmentType) {
    if (!EMPLOYMENT_TYPES.includes(req.query.employmentType)) {
      return res.status(400).json({ success: false, message: 'Invalid employmentType' });
    }
    filter.employmentType = req.query.employmentType;
  }
  const [jobs, total] = await Promise.all([
    Job.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
      .populate('recruiter', 'name').lean(),
    Job.countDocuments(filter)
  ]);
  res.json({
    success: true,
    data: { jobs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } }
  });
}));

router.get('/mine', requireAuth, allowRoles('RECRUITER'), asyncHandler(async (req, res) => {
  const jobs = await Job.find({ recruiter: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: { jobs } });
}));

router.post('/', requireAuth, allowRoles('RECRUITER'), asyncHandler(async (req, res) => {
  const job = await Job.create({ ...pickJobFields(req.body || {}), recruiter: req.user._id });
  res.status(201).json({ success: true, data: { job } });
}));

router.get('/:jobId/applications', requireAuth, allowRoles('RECRUITER'), validateId('jobId'), asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId);
  if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
  if (!job.recruiter.equals(req.user._id)) {
    return res.status(403).json({ success: false, message: 'You can only view applications for your jobs' });
  }
  const applications = await Application.find({ job: job._id })
    .sort({ createdAt: -1 }).populate('applicant', 'name email').populate('job', 'title company').lean();
  res.json({ success: true, data: { applications: applications.map(applicationView) } });
}));

router.get('/:jobId', validateId('jobId'), asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId).populate('recruiter', 'name').lean();
  if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
  res.json({ success: true, data: { job } });
}));

router.patch('/:jobId', requireAuth, allowRoles('RECRUITER'), validateId('jobId'), asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId);
  if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
  if (!job.recruiter.equals(req.user._id)) {
    return res.status(403).json({ success: false, message: 'You can only manage your own jobs' });
  }
  const fields = pickJobFields(req.body || {});
  if (!Object.keys(fields).length) {
    return res.status(400).json({ success: false, message: 'At least one editable job field is required' });
  }
  Object.assign(job, fields);
  await job.save();
  res.json({ success: true, data: { job } });
}));

router.delete('/:jobId', requireAuth, allowRoles('RECRUITER'), validateId('jobId'), asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId);
  if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
  if (!job.recruiter.equals(req.user._id)) {
    return res.status(403).json({ success: false, message: 'You can only manage your own jobs' });
  }
  await deleteJobApplications(job._id);
  await job.deleteOne();
  res.json({ success: true, data: { message: 'Job deleted' } });
}));

module.exports = router;
