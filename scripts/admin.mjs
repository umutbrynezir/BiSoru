// Kullanım: npm run admin -- kullanici_adi
import path from 'node:path';
import { api, done, node, withDb } from './lib.mjs';
await withDb(() => done(node(path.join(api, 'scripts/admin.mjs'), process.argv.slice(2)), 'Yetkilendirme')).catch(() => { process.exitCode = 1; });
