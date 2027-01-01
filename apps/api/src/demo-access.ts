import { randomInt, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { env } from './env.js';

// Yalnızca ayrı deneme veritabanında ve kodu giren oturumda geçerlidir.
const sessions = new Map<string, number>();
const codeFile = path.join(env.storageDir, '..', 'yonetim-kodu.txt');
function loadCode() {
  if (!env.demo) return '';
  if (!existsSync(codeFile)) {
    const code = Array.from({ length: 3 }, () => randomInt(10000).toString().padStart(4, '0')).join('-');
    writeFileSync(codeFile, code, { mode: 0o600, flag: 'wx' });
  }
  return readFileSync(codeFile, 'utf8').trim().replace(/[-\s]/g, '');
}
const code = loadCode();
export function unlockDemo(hash: string, input: string) {
  const value = input.replace(/[-\s]/g, '');
  if (!env.demo || !/^\d{12}$/.test(code) || !/^\d{12}$/.test(value) ||
      !timingSafeEqual(Buffer.from(value), Buffer.from(code))) return false;
  for (const [key, until] of sessions) if (until <= Date.now()) sessions.delete(key);
  sessions.set(hash, Date.now() + 8 * 3600_000);
  return true;
}
export const demoAdmin = (hash: string) => env.demo && (sessions.get(hash) ?? 0) > Date.now();
export const lockDemo = (hash: string) => sessions.delete(hash);
