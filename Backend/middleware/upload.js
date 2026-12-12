const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

const allowedTypes = new Map([
  ['application/pdf', '.pdf'],
  ['application/msword', '.doc'],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.docx']
]);

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename: (req, file, callback) => {
    const extension = allowedTypes.get(file.mimetype);
    callback(null, `${crypto.randomBytes(16).toString('hex')}${extension || ''}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    const expectedExtension = allowedTypes.get(file.mimetype);
    const actualExtension = path.extname(file.originalname).toLowerCase();
    if (!expectedExtension || actualExtension !== expectedExtension) {
      const error = new Error('Resume must be a PDF, DOC, or DOCX file');
      error.statusCode = 400;
      return callback(error);
    }
    callback(null, true);
  }
});

module.exports = upload;
