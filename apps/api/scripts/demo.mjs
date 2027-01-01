// Yalnızca yerel geliştirme. Üyelikli ortama ait veritabanı ve dosyalar kullanılmaz.
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { startDb } from './db.mjs';

if (process.env.NODE_ENV === 'production') throw new Error('Deneme modu yalnızca geliştirme içindir.');
const root = path.resolve(import.meta.dirname, '..');
const dir = path.join(root, 'storage', 'demo');
mkdirSync(dir, { recursive: true });
Object.assign(process.env, {
  NODE_ENV: 'development', BISORU_DEMO_ACTIVE: '1', API_PORT: '4002',
  DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:5442/postgres?sslmode=disable',
  DB_POOL: '1', STORAGE_DIR: path.join(dir, 'files'), SMTP_URL: '', WEB_ORIGIN: 'http://localhost:3000',
});
const pg = await startDb({ dir: path.join(dir, 'pgdata'), port: 5442 });
try {
  const migrations = path.join(root, 'prisma', 'migrations');
  await pg.db.exec('CREATE TABLE IF NOT EXISTS demo_migrations (name text primary key)');
  for (const name of readdirSync(migrations).filter(n => /^\d/.test(n)).sort()) {
    if ((await pg.db.query('SELECT 1 FROM demo_migrations WHERE name = $1', [name])).rows.length) continue;
    await pg.db.transaction(async tx => {
      await tx.exec(readFileSync(path.join(migrations, name, 'migration.sql'), 'utf8'));
      await tx.query('INSERT INTO demo_migrations VALUES ($1)', [name]);
    });
  }
  await import('./seed.mjs');
  const { createApp } = await import('../dist/app.js');
  const app = await createApp(false);
  await app.listen(4002, '127.0.0.1');
  console.log('BiSoru yerel deneme modu hazır.');
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => {
    await app.close();
    await pg.stop();
  });
} catch (error) {
  await pg.stop();
  throw error;
}
