require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');
const jobRoutes = require('./routes/jobs');
const applicationRoutes = require('./routes/applications');
const adminRoutes = require('./routes/admin');
const { notFound, errorHandler } = require('./middleware/errors');

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.get('/api/health', (req, res) => {
  const mongoose = require('mongoose');
  const readyState = mongoose.connection.readyState;
  const database = readyState === 1 ? 'connected' :
    readyState === 2 ? 'connecting' :
      readyState === 3 ? 'disconnecting' : 'disconnected';
  res.status(readyState === 1 ? 200 : 503).json({
    success: readyState === 1,
    ...(readyState === 1 ? {} : { message: 'Database is not connected' }),
    data: { status: 'ok', database }
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api', applicationRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  await connectDB();
  const port = process.env.PORT || 5000;
  return app.listen(port, () => {
    console.log(`Backend server running on port ${port}`);
  });
};

if (require.main === module) {
  startServer().catch((error) => {
    console.error(`Server startup failed: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
