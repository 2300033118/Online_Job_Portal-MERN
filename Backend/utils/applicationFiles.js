const fs = require('fs');
const path = require('path');

const uploadsDirectory = path.resolve(__dirname, '..', 'uploads');

const resumePath = (filename) => {
  if (typeof filename !== 'string' || path.basename(filename) !== filename || !/^[a-f0-9]{32}\.(pdf|doc|docx)$/.test(filename)) {
    return null;
  }
  const resolved = path.resolve(uploadsDirectory, filename);
  return resolved.startsWith(`${uploadsDirectory}${path.sep}`) ? resolved : null;
};

const deleteResume = async (filename) => {
  const target = resumePath(filename);
  if (!target) return;
  try {
    await fs.promises.unlink(target);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
};

const applicationView = (application) => {
  const value = typeof application.toObject === 'function' ? application.toObject() : { ...application };
  const filename = value.resume;
  delete value.resume;
  value.resumeUrl = filename ? `/api/applications/${value._id}/resume` : null;
  return value;
};

const deleteJobApplications = async (jobId) => {
  const { Application } = require('../models/Application');
  const applications = await Application.find({ job: jobId }).select('resume').lean();
  await Promise.all(applications.map((application) => deleteResume(application.resume)));
  await Application.deleteMany({ job: jobId });
};

module.exports = { resumePath, deleteResume, applicationView, deleteJobApplications };
