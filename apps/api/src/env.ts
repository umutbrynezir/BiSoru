import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dbUrl = process.env.DATABASE_URL;
export const env = {
  databaseUrl: dbUrl || 'postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable',
  /** Gömülü PGlite tek bağlantıyla çalışır. */
  dbPool: Number(process.env.DB_POOL || (dbUrl ? 10 : 1)),
  port: Number(process.env.API_PORT || 4000),
  webOrigin: process.env.WEB_ORIGIN || 'http://localhost:3000',
  storageDir: path.resolve(process.env.STORAGE_DIR || path.join(root, 'storage')),
  smtpUrl: process.env.SMTP_URL || '',
  mailFrom: process.env.MAIL_FROM || 'BiSoru <merhaba@bisoru.com>',
  demo: process.env.NODE_ENV === 'development' && process.env.BISORU_DEMO_ACTIVE === '1',
  production: process.env.NODE_ENV === 'production',
};
