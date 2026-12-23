import app from './app.js';
import { connectDB } from './config/db.js';
import { assertProductionConfig, env } from './config/env.js';
import { startReminderScheduler } from './services/notificationScheduler.js';

const start = async () => {
  try {
    assertProductionConfig();
    await connectDB(env.mongoUri);
    app.listen(env.port, () => {
      // eslint-disable-next-line no-console
      console.log(`Voyager API listening on http://localhost:${env.port}`);
      // eslint-disable-next-line no-console
      console.log(`Environment: ${env.nodeEnv} · Client: ${env.clientUrl}`);
      startReminderScheduler();
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Failed to start Voyager API:', error.message);
    process.exit(1);
  }
};

start();
