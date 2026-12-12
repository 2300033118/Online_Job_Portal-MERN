const mongoose = require('mongoose');

const EMPLOYMENT_TYPES = Object.freeze(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'TEMPORARY']);
const jobSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  company: { type: String, required: true, trim: true, maxlength: 160 },
  location: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, trim: true, maxlength: 20000 },
  requirements: { type: String, trim: true, maxlength: 10000, default: '' },
  employmentType: { type: String, required: true, enum: EMPLOYMENT_TYPES },
  salary: { type: String, trim: true, maxlength: 120, default: '' },
  recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }
}, { timestamps: true });

jobSchema.index({ createdAt: -1 });

module.exports = { Job: mongoose.model('Job', jobSchema), EMPLOYMENT_TYPES };
