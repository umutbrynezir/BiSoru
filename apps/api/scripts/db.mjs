// Geliştirme için gömülü PostgreSQL. Veriler apps/api/pgdata içinde kalıcıdır.
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import path from 'node:path';

export async function startDb({ dir = path.resolve(import.meta.dirname, '../pgdata'), port = 5433 } = {}) {
  const db = await PGlite.create(dir);
  const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1', maxConnections: 10 });
  await server.start();
  return { db, stop: async () => { await server.stop(); await db.close(); } };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const { stop } = await startDb();
  console.log('Gömülü PostgreSQL hazır: 127.0.0.1:5433');
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => stop().finally(() => process.exit(0)));
}
