import app from './app';
import { connectDatabase } from './config/db';
import { env } from './config/env';

async function bootstrap(): Promise<void> {
  await connectDatabase();
  app.listen(env.port, () => {
    console.log(`Legal Portal API listening on port ${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
