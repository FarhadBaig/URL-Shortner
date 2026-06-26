const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const urlRoutes = require('./routes/urlRoutes');
const { redirectToOriginal } = require('./controllers/urlController');
const { asyncHandler } = require('./utils/asyncHandler');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  })
);
app.use(express.json({ limit: '10kb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));

app.use('/api', urlRoutes);

// Public redirect route. Kept last so it never shadows /api or /health.
app.get('/:code', asyncHandler(redirectToOriginal));

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
