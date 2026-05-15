import { createApp } from './app';
import { createAppConfig } from './app-config';
import { createRepositories } from './data/app-dependencies';
import { seedDatabase } from './data/in-memory/seed';
import { getPort, shouldSeedOnStartup } from './config/env';

async function main(): Promise<void> {
  const deps = createRepositories();

  if (shouldSeedOnStartup()) {
    await seedDatabase(deps);
    console.log('Startup seed loaded');
  }

  const app = createApp(createAppConfig(deps));
  const port = getPort();

  app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
