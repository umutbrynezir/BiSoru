// Derler, veritabanı şemasını kurar, BiSoru içeriklerini ekler. Yeniden çalıştırmak güvenlidir.
import path from 'node:path';
import { api, done, node, npmRun, withDb } from './lib.mjs';
await done(npmRun('build', '@bisoru/core'), 'core derlemesi');
await done(npmRun('build', '@bisoru/api'), 'API derlemesi');
await withDb(async () => {
  await done(npmRun('migrate', '@bisoru/api'), 'Veritabanı geçişi');
  await done(node(path.join(api, 'scripts/seed.mjs')), 'İçerik ekleme');
});
console.log('\nKurulum tamam. Başlatmak için: npm run dev');
