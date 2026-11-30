import 'dotenv/config';
import { createApp } from './app.js';
import { closeDatabase } from './config/database.js';
import { env } from './config/env.js';

const server = createApp().listen(env.port, () => {
  console.log(`RentSafe API listening on http://localhost:${env.port}`);
});

function shutdown(signal) {
  console.log(`${signal} received; shutting down.`);
  server.close(async (error) => {
    try {
      await closeDatabase();
    } catch (databaseError) {
      console.error('Database shutdown failed:', databaseError.message);
    }
    if (error) {
      console.error('HTTP shutdown failed:', error.message);
      process.exit(1);
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
