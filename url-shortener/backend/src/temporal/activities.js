const { ApplicationFailure } = require('@temporalio/activity');
const { pool } = require('../config/db');

/**
 * Records a click event and increments the link's click counter, atomically.
 *
 * This runs as a Temporal Activity. If it throws a *retryable* error (a
 * dropped connection, a transient network blip), Temporal will retry it
 * automatically using the workflow's retry policy - even across worker
 * restarts. If the target URL no longer exists, that's a permanent problem
 * no amount of retrying will fix, so it's thrown as non-retryable.
 */
async function recordClickActivity({ urlId, referrer }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query('INSERT INTO click_events (url_id, referrer) VALUES ($1, $2)', [
      urlId,
      referrer,
    ]);

    const updated = await client.query(
      'UPDATE urls SET click_count = click_count + 1 WHERE id = $1 RETURNING id',
      [urlId]
    );

    if (updated.rowCount === 0) {
      await client.query('ROLLBACK');
      throw ApplicationFailure.nonRetryable(
        `URL with id ${urlId} no longer exists; click cannot be attributed.`,
        'UrlNotFound'
      );
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { recordClickActivity };
