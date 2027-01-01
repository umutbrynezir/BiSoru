import { createApp } from './app.js';
import { env } from './env.js';

const app = await createApp();
await app.listen(env.port, '127.0.0.1');
