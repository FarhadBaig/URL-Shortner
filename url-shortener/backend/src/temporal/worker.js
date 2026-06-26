require('dotenv').config();

const { Worker, NativeConnection } = require('@temporalio/worker');
const activities = require('./activities');

const TEMPORAL_ADDRESS = process.env.TEMPORAL_ADDRESS || 'localhost:7233';
const TEMPORAL_NAMESPACE = process.env.TEMPORAL_NAMESPACE || 'default';
const TASK_QUEUE = process.env.TEMPORAL_TASK_QUEUE || 'click-tracking';

async function run() {
  const connection = await NativeConnection.connect({ address: TEMPORAL_ADDRESS });

  const worker = await Worker.create({
    connection,
    namespace: TEMPORAL_NAMESPACE,
    taskQueue: TASK_QUEUE,
    workflowsPath: require.resolve('./workflows'),
    activities,
  });

  console.log(
    `Temporal worker polling task queue "${TASK_QUEUE}" on namespace "${TEMPORAL_NAMESPACE}" (${TEMPORAL_ADDRESS})`
  );

  await worker.run();
}

run().catch((err) => {
  console.error('[temporal worker] fatal error', err);
  process.exit(1);
});
