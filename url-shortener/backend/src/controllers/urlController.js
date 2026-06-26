const { query } = require('../config/db');
const { generateShortCode } = require('../utils/shortCode');
const { validateUrl } = require('../utils/validateUrl');
const { AppError } = require('../middleware/errorHandler');
const { getTemporalClient } = require('../temporal/client');

const TEMPORAL_TASK_QUEUE = process.env.TEMPORAL_TASK_QUEUE || 'click-tracking';

const BASE_URL = process.env.BASE_URL || 'http://localhost:4000';
const MAX_GENERATION_ATTEMPTS = 5;

function toPublicShape(row) {
  return {
    shortCode: row.short_code,
    shortUrl: `${BASE_URL}/${row.short_code}`,
    originalUrl: row.original_url,
    clickCount: row.click_count,
    createdAt: row.created_at,
  };
}

async function createShortUrl(req, res) {
  const { valid, url, reason } = validateUrl(req.body?.url);
  if (!valid) {
    throw new AppError(400, reason);
  }

  // Dedupe: if this exact URL was already shortened, hand back the same code
  // instead of creating a duplicate row.
  const existing = await query('SELECT * FROM urls WHERE original_url = $1 LIMIT 1', [url]);
  if (existing.rows.length > 0) {
    return res.status(200).json(toPublicShape(existing.rows[0]));
  }

  let attempt = 0;
  while (attempt < MAX_GENERATION_ATTEMPTS) {
    const shortCode = generateShortCode();
    try {
      const inserted = await query(
        `INSERT INTO urls (short_code, original_url) VALUES ($1, $2) RETURNING *`,
        [shortCode, url]
      );
      return res.status(201).json(toPublicShape(inserted.rows[0]));
    } catch (err) {
      // 23505 = unique_violation. Astronomically unlikely with this alphabet/length,
      // but retry on collision rather than fail the request.
      if (err.code === '23505') {
        attempt += 1;
        continue;
      }
      throw err;
    }
  }

  throw new AppError(500, 'Could not generate a unique short code. Please try again.');
}

async function redirectToOriginal(req, res) {
  const { code } = req.params;

  const result = await query('SELECT * FROM urls WHERE short_code = $1 LIMIT 1', [code]);
  if (result.rows.length === 0) {
    throw new AppError(404, 'This short link does not exist.');
  }

  const url = result.rows[0];
  const referrer = req.get('referer') || null;

  // Hand the click off to Temporal as a durable workflow. We only await the
  // *start* call (a fast round trip that durably enqueues the work on the
  // server) - not the workflow's completion - so the redirect stays snappy.
  // Once start() resolves, the click survives even if this process crashes
  // a moment later: Temporal will keep retrying the write until it succeeds.
  try {
    const client = await getTemporalClient();
    await client.workflow.start('recordClickWorkflow', {
      taskQueue: TEMPORAL_TASK_QUEUE,
      workflowId: `click-${url.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      args: [{ urlId: url.id, referrer }],
    });
  } catch (err) {
    // Temporal itself is unreachable (e.g. its container isn't up). Don't
    // lose the click entirely - fall back to a best-effort direct write,
    // and log loudly so the outage is visible.
    console.error('[temporal] could not start click workflow, falling back to direct write', err);
    query('INSERT INTO click_events (url_id, referrer) VALUES ($1, $2)', [url.id, referrer]).catch(
      (e) => console.error('[fallback insert failed]', e)
    );
    query('UPDATE urls SET click_count = click_count + 1 WHERE id = $1', [url.id]).catch((e) =>
      console.error('[fallback update failed]', e)
    );
  }

  res.redirect(302, url.original_url);
}

async function getStats(req, res) {
  const { code } = req.params;

  const urlResult = await query('SELECT * FROM urls WHERE short_code = $1 LIMIT 1', [code]);
  if (urlResult.rows.length === 0) {
    throw new AppError(404, 'This short link does not exist.');
  }
  const url = urlResult.rows[0];

  const dailyResult = await query(
    `SELECT date_trunc('day', clicked_at) AS day, COUNT(*) AS count
     FROM click_events
     WHERE url_id = $1 AND clicked_at >= NOW() - INTERVAL '14 days'
     GROUP BY day
     ORDER BY day ASC`,
    [url.id]
  );

  res.status(200).json({
    ...toPublicShape(url),
    clicksByDay: dailyResult.rows.map((row) => ({
      date: row.day,
      count: Number(row.count),
    })),
  });
}

module.exports = { createShortUrl, redirectToOriginal, getStats };
