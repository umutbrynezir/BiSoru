// Veritabanı, API ve web arayüzünü birlikte çalıştırır.
import path from 'node:path';
import { spawn } from 'node:child_process';
import { api, embedded, isOpen, node, root, waitPort } from './lib.mjs';
const kids = [];
const stop = () => { for (const k of kids) k.kill(); };
const run = (child) => { kids.push(child); child.on('exit', () => { stop(); process.exitCode ||= 1; }); };
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { process.exitCode = 0; stop(); });
const demo = process.env.BISORU_DEMO === '1' && !process.argv.includes('--prod');
if (demo) {
  if (!(await isOpen(4002))) run(node(path.join(api, 'scripts/demo.mjs'), [], api));
  await waitPort(4002);
} else {
  if (embedded && !(await isOpen(5433))) run(node(path.join(api, 'scripts/db.mjs')));
  if (embedded) await waitPort(5433);
  run(node(path.join(api, 'dist/main.js'), [], api));
  await waitPort(Number(process.env.API_PORT || 4000));
}
const web = path.join(root, 'apps/web');
await new Promise((r) => node(path.join(web, 'scripts/copy-pdfjs.mjs')).on('exit', r));
run(spawn(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), process.argv.includes('--prod') ? 'start' : 'dev', '-p', '3000', '-H', 'localhost'], { cwd: web, stdio: 'inherit' }));
