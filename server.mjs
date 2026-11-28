// Production entry: the Node server the build made, plus a clean shutdown.
// In a container our process is PID 1, and PID 1 ignores SIGTERM unless it
// handles it itself, so without this `docker stop` waits 10 s and kills us.
import { serve } from './dist/server/node.js';

const server = serve();

function shutdown(signal) {
  console.log(`${signal}: no new connections; finishing open requests`);
  server.close(() => process.exit(0));
  server.closeIdleConnections();
  // Live board streams never end by themselves: give them 3 s, then close.
  setTimeout(() => server.closeAllConnections(), 3000).unref();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
