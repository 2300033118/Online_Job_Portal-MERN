const mongoose = require('mongoose');

const validateId = (parameter) => (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params[parameter])) {
    return res.status(400).json({ success: false, message: `Invalid ${parameter}` });
  }
  next();
};

const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

module.exports = { validateId, asyncHandler };
