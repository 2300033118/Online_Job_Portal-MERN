const express = require('express');
const fs = require('fs');
const { Job } = require('../models/Job');
const { Application, APPLICATION_STATUSES } = require('../models/Application');
const { requireAuth, allowRoles } = require('../middleware/auth');
const { validateId, asyncHandler } = require('../middleware/validate');
const { applicationView, resumePath, deleteResume } = require('../utils/applicationFiles');
const upload = require('../middleware/upload');

const router = express.Router();

router.get('/applications/mine', requireAuth, allowRoles('JOB_SEEKER'), asyncHandler(async (req, res) => {
  const applications = await Application.find({ applicant: req.user._id })
    .sort({ createdAt: -1 }).populate('job').lean();
  res.json({ success: true, data: { applications: applications.map(applicationView) } });
}));

router.get('/applications/:id/resume', requireAuth, validateId('id'), asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id).populate('job');
  if (!application) return res.status(404).json({ success: false, message: 'Application not found' });
  const isApplicant = application.applicant.equals(req.user._id);
  const isRecruiter = req.user.role === 'RECRUITER' &&
    application.job && application.job.recruiter.equals(req.user._id);
  if (!isApplicant && !isRecruiter && req.user.role !== 'ADMIN') {
    return res.status(403).json({ success: false, message: 'You cannot access this resume' });
  }
  const target = resumePath(application.resume);
  if (!target) return res.status(404).json({ success: false, message: 'Resume not found' });
  try {
    await fs.promises.access(target, fs.constants.R_OK);
  } catch (error) {
    return res.status(404).json({ success: false, message: 'Resume not found' });
  }
  res.download(target, `resume${require('path').extname(target)}`);
}));

router.post('/jobs/:jobId/applications', requireAuth, allowRoles('JOB_SEEKER'), validateId('jobId'), asyncHandler(async (req, res, next) => {
  const job = await Job.findById(req.params.jobId);
  if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
  if (await Application.exists({ job: job._id, applicant: req.user._id })) {
    return res.status(409).json({ success: false, message: 'You have already applied to this job' });
  }
  req.job = job;
  next();
}), upload.single('resume'), asyncHandler(async (req, res) => {
  const coverLetter = req.body && req.body.coverLetter;
  if (coverLetter !== undefined && (typeof coverLetter !== 'string' || coverLetter.length > 10000)) {
    if (req.file) await deleteResume(req.file.filename);
    return res.status(400).json({ success: false, message: 'Cover letter must be 10,000 characters or fewer' });
  }
  try {
    const application = await Application.create({
      job: req.job._id,
      applicant: req.user._id,
      coverLetter: coverLetter || '',
      resume: req.file ? req.file.filename : null
    });
    res.status(201).json({ success: true, data: { application: applicationView(application) } });
  } catch (error) {
    if (req.file) await deleteResume(req.file.filename);
    throw error;
  }
}));

router.patch('/applications/:id/status', requireAuth, allowRoles('RECRUITER'), validateId('id'), asyncHandler(async (req, res) => {
  const status = req.body && req.body.status;
  if (!APPLICATION_STATUSES.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid application status' });
  }
  const application = await Application.findById(req.params.id).populate('job');
  if (!application) return res.status(404).json({ success: false, message: 'Application not found' });
  if (!application.job || !application.job.recruiter.equals(req.user._id)) {
    return res.status(403).json({ success: false, message: 'You can only manage applications for your jobs' });
  }
  application.status = status;
  await application.save();
  res.json({ success: true, data: { application: applicationView(application) } });
}));

module.exports = router;
