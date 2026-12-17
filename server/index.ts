import { serve } from '@hono/node-server';
import { createApp, logStartup } from './app';
import { closeDb } from './db';

const port = Number(process.env.PORT) || 3000;
const app = createApp();

const server = serve({ fetch: app.fetch, port, hostname: '0.0.0.0' }, (info) => {
  logStartup(info.port);
});

function shutdown() {
  closeDb();
  server.close();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
