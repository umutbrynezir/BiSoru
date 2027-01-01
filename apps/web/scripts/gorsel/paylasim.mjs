// Bağlantı paylaşılınca görünen görseli ve telefon ana ekran simgesini üretir. Edge veya Chrome gerekir (TARAYICI değişkeniyle yolu verilebilir).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const browser = process.env.TARAYICI || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const app = path.resolve(import.meta.dirname, '../../src/app'), tmp = mkdtempSync(path.join(tmpdir(), 'bisoru-'));
const shot = path.join(tmp, 'paylasim.png');
execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${path.join(tmp, 'profil')}`, '--window-size=1200,630', '--virtual-time-budget=4000', `--screenshot=${shot}`, pathToFileURL(path.join(import.meta.dirname, 'paylasim.html')).href], { stdio: 'ignore' });
await sharp(shot).resize(1200, 630, { fit: 'cover', position: 'top' }).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(app, 'opengraph-image.jpg'));
writeFileSync(path.join(app, 'opengraph-image.alt.txt'), 'BiSoru: testini PDF üzerinde çöz, netini gör');
const icon = '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 36 36"><rect width="36" height="36" fill="#0c1734"/><circle cx="18" cy="18" r="11.75" fill="none" stroke="#b4ccff" stroke-width="2.5"/><circle cx="18" cy="18" r="7.5" fill="#fff"/></svg>';
await sharp(Buffer.from(icon)).png().toFile(path.join(app, 'apple-icon.png'));
try { rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }); } catch { /* tarayıcı profili birazdan kapanır */ }
