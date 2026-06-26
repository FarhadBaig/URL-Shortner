// Hostnames/ranges we refuse to shorten links to, so this service can't be used
// as an open redirector into internal infrastructure.
const BLOCKED_HOSTNAMES = new Set(['localhost', '0.0.0.0']);

const PRIVATE_IP_PATTERNS = [
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
];

function isPrivateHostname(hostname) {
  if (BLOCKED_HOSTNAMES.has(hostname)) return true;
  if (hostname === '::1') return true;
  return PRIVATE_IP_PATTERNS.some((pattern) => pattern.test(hostname));
}

/**
 * Validates a user-supplied URL string.
 * Returns { valid: true, url: string } or { valid: false, reason: string }.
 */
function validateUrl(input) {
  if (typeof input !== 'string' || input.trim().length === 0) {
    return { valid: false, reason: 'URL is required.' };
  }

  if (input.length > 2048) {
    return { valid: false, reason: 'URL is too long (max 2048 characters).' };
  }

  let parsed;
  try {
    parsed = new URL(input.trim());
  } catch {
    return { valid: false, reason: 'That does not look like a valid URL.' };
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return { valid: false, reason: 'Only http and https URLs are supported.' };
  }

  if (isPrivateHostname(parsed.hostname)) {
    return { valid: false, reason: 'URLs pointing to internal/private addresses are not allowed.' };
  }

  return { valid: true, url: parsed.toString() };
}

module.exports = { validateUrl };
