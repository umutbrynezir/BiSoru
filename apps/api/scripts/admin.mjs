// Kullanım: npm run admin -- kullanici_adi
import { PrismaService } from '../dist/prisma.service.js';
const username = process.argv[2];
if (!username) { console.error('Kullanıcı adı yaz: npm run admin -- kullanici_adi'); process.exit(1); }
const db = new PrismaService();
const { count } = await db.user.updateMany({ where: { username }, data: { role: 'SUPERADMIN' } });
console.log(count ? `${username} artık süper yönetici.` : `${username} bulunamadı. Önce siteden kayıt ol.`);
await db.$disconnect();
process.exit(count ? 0 : 1);
