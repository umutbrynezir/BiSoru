import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Response } from 'express';
import { randomUUID } from 'node:crypto';
import { mkdir, open, readFile, rename, copyFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { env } from './env.js';

export const MAX_PDF = 100 * 1024 * 1024;
export const MAX_IMAGE = 5 * 1024 * 1024;
export const uploadTmp = path.join(env.storageDir, 'tmp');

const IMAGE_TYPES: [string, string, (b: Buffer) => boolean][] = [
  ['png', 'image/png', (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))],
  ['jpg', 'image/jpeg', (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['webp', 'image/webp', (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP'],
];

/** Yerel disk sürücüsü. R2'ye geçişte yalnızca bu sınıf değişir. */
@Injectable()
export class StorageService {
  private resolve(key: string) {
    if (!/^(pdf|img)\/[a-z0-9-]+\.[a-z]+$/.test(key)) throw new NotFoundException('Dosya bulunamadı.');
    return path.join(env.storageDir, key);
  }

  private async place(tmp: string, key: string) {
    const target = this.resolve(key);
    await mkdir(path.dirname(target), { recursive: true });
    await rename(tmp, target).catch(async () => { await copyFile(tmp, target); await rm(tmp, { force: true }); });
    return key;
  }

  private async head(file: string) {
    const h = await open(file);
    try { const b = Buffer.alloc(1024); await h.read(b, 0, 1024, 0); return b; } finally { await h.close(); }
  }

  /** Uzantıya güvenmez. İmzayı okur, dosyayı gerçekten açıp sayfa sayısını alır. */
  async savePdf(file: { path: string } | undefined) {
    if (!file) throw new BadRequestException('Bir PDF dosyası seç.');
    try {
      if (!(await this.head(file.path)).includes('%PDF-')) throw new BadRequestException('Bu dosya bir PDF değil.');
      const pageCount = await this.countPages(file.path);
      return { key: await this.place(file.path, `pdf/${randomUUID()}.pdf`), pageCount };
    } finally { await rm(file.path, { force: true }); }
  }

  private async countPages(file: string) {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const task = pdfjs.getDocument({ data: new Uint8Array(await readFile(file)), verbosity: 0 });
    try { return (await task.promise).numPages; }
    catch (e) {
      throw new BadRequestException((e as Error).name === 'PasswordException'
        ? 'Bu PDF şifreli. Şifresini kaldırıp yeniden yükle.' : 'PDF açılamadı. Dosya bozuk olabilir.');
    } finally { await task.destroy(); }
  }

  async saveImage(file: { path: string } | undefined) {
    if (!file) throw new BadRequestException('Bir görsel seç.');
    try {
      const head = await this.head(file.path);
      const type = IMAGE_TYPES.find(([, , test]) => test(head));
      if (!type) throw new BadRequestException('Yalnızca PNG, JPEG veya WebP yükleyebilirsin.');
      return await this.place(file.path, `img/${randomUUID()}.${type[0]}`);
    } finally { await rm(file.path, { force: true }); }
  }

  send(res: Response, key: string, cache: 'private' | 'public') {
    const file = this.resolve(key);
    if (!existsSync(file)) throw new NotFoundException('Dosya bulunamadı.');
    const ext = path.extname(key).slice(1);
    res.sendFile(path.basename(file), {
      root: path.dirname(file),
      headers: {
        'Content-Type': ext === 'pdf' ? 'application/pdf' : IMAGE_TYPES.find(([e]) => e === ext)![1],
        'Cache-Control': `${cache}, max-age=${cache === 'public' ? 31536000 : 3600}`,
        'Content-Security-Policy': "default-src 'none'; sandbox",
      },
    });
  }

  async remove(key: string | null | undefined) { if (key) await rm(this.resolve(key), { force: true }); }
}
