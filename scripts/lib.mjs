import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
export const root = path.resolve(import.meta.dirname, '..');
if (existsSync(path.join(root, '.env'))) process.loadEnvFile(path.join(root, '.env'));
/** .env içinde boş bırakılan satırlar varsayılanları ezmesin. */
for (const k of ['DATABASE_URL', 'DB_POOL', 'STORAGE_DIR', 'SMTP_URL']) if (process.env[k] === '') delete process.env[k];
export const embedded = !process.env.DATABASE_URL;
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
export const npmRun = (script, pkg) => spawn(npm, ['run', script, '-w', pkg], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
export const node = (file, args = [], cwd = path.dirname(path.dirname(file))) => spawn(process.execPath, [file, ...args], { cwd, stdio: 'inherit' });
export const done = (child, name) => new Promise((ok, fail) => child.on('exit', (code) => (code ? fail(new Error(`${name} başarısız oldu (${code})`)) : ok())));
export const isOpen = (port) => new Promise((r) => { const s = net.connect(port, '127.0.0.1'); s.on('connect', () => { s.destroy(); r(true); }); s.on('error', () => r(false)); });
export async function waitPort(port, sec = 60) { for (let i = 0; i < sec * 4; i++) { if (await isOpen(port)) return; await new Promise((r) => setTimeout(r, 250)); } throw new Error(`${port} portu açılmadı`); }
export const api = path.join(root, 'apps/api');
export async function withDb(fn) {
  const db = embedded && !(await isOpen(5433)) ? node(path.join(api, 'scripts/db.mjs')) : null;
  try { if (embedded) await waitPort(5433); return await fn(); } finally { if (db) { const closed = new Promise((r) => db.on('exit', r)); db.kill(); await closed; } }
}
