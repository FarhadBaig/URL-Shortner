const { Client, Connection } = require('@temporalio/client');

const TEMPORAL_ADDRESS = process.env.TEMPORAL_ADDRESS || 'localhost:7233';
const TEMPORAL_NAMESPACE = process.env.TEMPORAL_NAMESPACE || 'default';

let clientPromise = null;

function getTemporalClient() {
  if (!clientPromise) {
    clientPromise = Connection.connect({ address: TEMPORAL_ADDRESS }).then(
      (connection) => new Client({ connection, namespace: TEMPORAL_NAMESPACE })
    );
    // If the initial connection fails, allow a later call to retry instead of
    // permanently caching a broken promise.
    clientPromise.catch(() => {
      clientPromise = null;
    });
  }
  return clientPromise;
}

module.exports = { getTemporalClient };
