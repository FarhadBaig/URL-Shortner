const rateLimit = require('express-rate-limit');

// 30 new links per 15 minutes per IP is generous for a real user, restrictive for a script.
const shortenLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many links created from this address. Try again later.' },
});

module.exports = { shortenLimiter };
