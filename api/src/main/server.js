import { loadConfig } from '../core/config.js';
import { createDependencies } from '../core/dependencies.js';
import { createApp } from './app.js';

const config = loadConfig();
const { routes, isDevLogin } = createDependencies(config);
const server = createApp({ config, routes }).listen(config.port, () => {
  console.log(JSON.stringify({ level: 'info', message: 'vmeet-api siap', port: config.port, appEnv: config.appEnv, isDevLogin }));
});

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
