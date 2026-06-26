const express = require('express');
const { asyncHandler } = require('../utils/asyncHandler');
const { shortenLimiter } = require('../middleware/rateLimiter');
const { createShortUrl, getStats } = require('../controllers/urlController');

const router = express.Router();

router.post('/shorten', shortenLimiter, asyncHandler(createShortUrl));
router.get('/stats/:code', asyncHandler(getStats));

module.exports = router;
