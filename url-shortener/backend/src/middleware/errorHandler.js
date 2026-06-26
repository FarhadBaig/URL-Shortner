class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function notFoundHandler(req, res) {
  res.status(404).json({ error: 'Not found.' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;

  if (statusCode >= 500) {
    // Only log full detail server-side; never send stack traces to the client.
    console.error('[error]', err);
  }

  res.status(statusCode).json({
    error: statusCode >= 500 ? 'Something went wrong on our end.' : err.message,
  });
}

module.exports = { AppError, notFoundHandler, errorHandler };
