const mongoose = require('mongoose');

const APPLICATION_STATUSES = Object.freeze(['SUBMITTED', 'REVIEWING', 'SHORTLISTED', 'REJECTED', 'HIRED']);
const applicationSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  applicant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  coverLetter: { type: String, trim: true, maxlength: 10000, default: '' },
  resume: { type: String, default: null },
  status: { type: String, enum: APPLICATION_STATUSES, default: 'SUBMITTED' }
}, { timestamps: true });

applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });

module.exports = { Application: mongoose.model('Application', applicationSchema), APPLICATION_STATUSES };
