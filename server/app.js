// Builds the Express app. index.js starts it; the tests import it directly.
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import reportRoutes from './routes/reportRoutes.js';
import routeRoutes from './routes/routeRoutes.js';
import userRoutes from './routes/userRoutes.js';
import alertRoutes from './routes/alertRoutes.js';
import groupRoutes from './routes/groupRoutes.js';
import incidentRoutes from './routes/incidentRoutes.js';
import errorHandler from './middleware/errorHandler.js';
import HttpError from './utils/HttpError.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    throw new HttpError(503, 'Database is not connected');
  }
  res.json({ success: true, data: { status: 'ok', database: 'connected' } });
});

app.use('/api/routes', routeRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/users', userRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/incidents', incidentRoutes);

app.use((req, res) => {
  throw new HttpError(404, `Not found: ${req.method} ${req.path}`);
});
app.use(errorHandler);

export default app;
