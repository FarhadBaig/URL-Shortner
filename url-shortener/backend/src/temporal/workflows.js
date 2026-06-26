const { proxyActivities } = require('@temporalio/workflow');

const { recordClickActivity } = proxyActivities({
  // Generous, but bounded: if Postgres is down for a while, Temporal keeps
  // retrying with backoff rather than dropping the click - but a single
  // attempt is still capped so a truly stuck activity doesn't run forever.
  startToCloseTimeout: '30 seconds',
  retry: {
    initialInterval: '1 second',
    backoffCoefficient: 2,
    maximumInterval: '1 minute',
    maximumAttempts: 50,
  },
});

/**
 * Durable workflow that records a single click. Started (but not awaited to
 * completion) by the API on every redirect. Temporal guarantees this either
 * eventually completes or fails permanently and visibly in the Web UI -
 * it never just silently disappears the way a fire-and-forget DB write would.
 */
async function recordClickWorkflow(input) {
  await recordClickActivity(input);
}

module.exports = { recordClickWorkflow };
