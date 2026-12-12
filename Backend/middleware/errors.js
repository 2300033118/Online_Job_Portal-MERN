const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  let status = error.statusCode || error.status || 500;
  let message = error.message || 'Internal server error';
  if (error.name === 'ValidationError') {
    status = 400;
    message = Object.values(error.errors).map((item) => item.message).join(', ');
  } else if (error.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier';
  } else if (error.code === 11000) {
    status = 409;
    message = 'A record with these details already exists';
  } else if (error.name === 'MulterError') {
    status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = error.code === 'LIMIT_FILE_SIZE' ? 'Resume exceeds the 5 MB limit' : 'Invalid resume upload';
  }
  if (status >= 500) {
    console.error(error);
    message = 'Internal server error';
  }
  res.status(status).json({ success: false, message });
};

module.exports = { notFound, errorHandler };
