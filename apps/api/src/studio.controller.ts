import { Awards } from './awards.service.js';
import { Get, BadRequestException, Body, Controller, HttpCode, Post, Res } from '@nestjs/common';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { env } from './env.js';
import { rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { finished } from 'node:stream/promises';
import PDFDocument from 'pdfkit';
import type { Response } from 'express';
import { z } from 'zod';
import { figureSchema, generateFigures, modeSchema } from './visual-questions.js';
import {
  scenes,
  sceneIn,
  EXAMS,
  SUBJECTS,
  DIFFICULTIES,
  chooseFigure,
  drawFigure,
  figureWidth,
  figureHeight,
  type Figure,
} from '@bisoru/core';
import { Auth, Limit, Me, parse } from './http.js';
import type { User } from './generated/prisma/client.js';
import { AiGateway } from './ai-gateway.js';
import { PrismaService } from './prisma.service.js';
import { StorageService, uploadTmp } from './storage.service.js';
import { generateText, normalize, optionKey } from './text-questions.js';
import { checkLinear } from './check-linear.js';
import { spawn } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { type PracticeItem, themeFor, alternatives, illustration, illustratedTask, quantitativeTheme } from '@bisoru/core';
import { remember, citation, needsSource, verifiedQuestions } from './verified-questions.js';
import { summary, research } from './exam-research.js';

const selection = z
  .object({
    exam: z.enum(EXAMS),
    year: z.number().int().min(2022).max(2027),
    from: z.number().int().min(1999).max(2026),
    legacy: z.boolean(),
    subject: z.enum(SUBJECTS).exclude(['Karma']),
    topic: z.string().trim().min(2, 'Konu yaz.').max(80),
    difficulty: z.enum(['KOLAY', 'ORTA', 'ZOR']),
    style: z.enum(['Karışık', 'Bilgi', 'Yorum', 'Yeni nesil', 'İşlem', 'Paragraf']),
  })
  .refine((v) => v.from <= v.year && (v.exam === 'YDT') === (v.subject === 'Yabancı Dil'), 'Sınav, ders ve yıl aralığını kontrol et.');
const option = z
  .string()
  .trim()
  .min(1)
  .max(220)
  .transform((s) => s.replace(/^[A-E][.)]\s+/, '').trim());
const item = z
  .object({
    figure: figureSchema.optional(),
    question: z.string().trim().min(6).max(1100),
    choices: z.array(option).length(5),
    answer: z.enum(['A', 'B', 'C', 'D', 'E']),
    explanation: z.string().trim().min(3).max(1200),
  })
  .refine((q) => q.choices.every(Boolean) && new Set(q.choices.map(optionKey)).size === 5, 'Her soru için beş farklı seçenek yaz.');
const make = selection.safeExtend({
  layout: z.number().int().min(-1).max(5).optional(),
  visual: modeSchema.default('text'),
  scene: z.enum(scenes).optional(),
  previousFigures: z.array(figureSchema).max(30).default([]),
  count: z.number().int().min(1).max(3),
  cloud: z.boolean(),
  notes: z.string().trim().max(400),
  previous: z.array(z.string().max(150)).max(30),
});
const save = selection
  .safeExtend({
    title: z.string().trim().min(3, 'Test başlığı en az 3 karakter olmalı.').max(100),
    items: z.array(item).min(1).max(30),
  })
  .refine(
    (t) => new Set(t.items.map((i) => normalize(i.question) + JSON.stringify(i.figure ?? null))).size === t.items.length,
    'Tekrarlanan soruları değiştir.',
  );
const fonts = path.join(path.dirname(createRequire(import.meta.url).resolve('dejavu-fonts-ttf/package.json')), 'ttf');
const letters = 'ABCDE';

const figureScale = 0.84;
function placeFigure(doc: PDFKit.PDFDocument, figure: Figure, y: number) {
  doc
    .save()
    .translate(82 + (470 - figureWidth * figureScale) / 2, y)
    .scale(figureScale);
  doc.roundedRect(0, 0, figureWidth, figureHeight, 9).lineWidth(1).fillAndStroke('#FFFFFF', '#CFDCEC');
  for (const part of drawFigure(figure)) {
    if (part.op === 'text') {
      doc
        .font(part.bold ? 'b' : 'r')
        .fontSize(part.size)
        .fillColor(part.color);
      doc.text(part.text, part.x - doc.widthOfString(part.text) / 2, part.y - doc.currentLineHeight() / 2, { lineBreak: false });
    } else if (part.op === 'circle') doc.circle(part.x, part.y, part.r).fill(part.fill);
    else {
      doc.path(part.d).lineWidth(part.width).lineJoin('round');
      if (part.stroke && part.fill) doc.fillAndStroke(part.fill, part.stroke);
      else if (part.stroke) doc.stroke(part.stroke);
      else doc.fill(part.fill!);
    }
  }
  doc.restore();
}
async function render(test: z.infer<typeof save>, file: string) {
  const doc = new PDFDocument({ size: 'A4', autoFirstPage: false, margin: 0, info: { Title: test.title, Author: 'BiSoru' } });
  const output = createWriteStream(file, { flags: 'wx' });
  doc.pipe(output);
  const complete = finished(output);
  const pages: number[] = [];
  const navy = '#112449',
    blue = '#2456CE',
    muted = '#52637E';
  try {
    doc.registerFont('b', path.join(fonts, 'DejaVuSans-Bold.ttf')).registerFont('r', path.join(fonts, 'DejaVuSans.ttf'));
    let page = 0,
      y = 999;
    function next() {
      doc.addPage();
      page++;
      y = 135;
      doc.rect(0, 0, 596, 100).fill(navy);
      doc.font('b').fontSize(13).fillColor('#FFFFFF').text('BiSoru', 40, 24);
      doc
        .font('r')
        .fontSize(9)
        .fillColor('#C7DCFF')
        .text(test.exam + '  /  ' + test.year + '  /  ' + test.subject + '  /  ' + DIFFICULTIES[test.difficulty], 143, 27, {
          width: 410,
          align: 'right',
        });
      doc.font('b').fontSize(15).fillColor('#FFFFFF').text(test.title, 40, 48, { width: 514, height: 42, ellipsis: true });
      doc
        .font('r')
        .fontSize(8.5)
        .fillColor(muted)
        .text(test.topic + '   •   ' + test.items.length + ' soru', 40, 110, { width: 514, height: 16, ellipsis: true });
      doc.moveTo(40, 788).lineTo(555, 788).lineWidth(0.8).stroke('#CAD5E4');
      doc
        .font('r')
        .fontSize(8)
        .fillColor(muted)
        .text('BiSoru   /   Özgün çalışma testi     •     Çözümler test sonunda uygulamada', 40, 802);
      doc.font('b').text('S. ' + page, 482, 802, { width: 72, align: 'right' });
    }
    for (const [i, q] of test.items.entries()) {
      let size = 11.2,
        h = 0;
      const inline = !!q.figure && q.choices.every((v) => doc.font('r').fontSize(size).widthOfString(v) <= 64 && !v.includes('\n'));
      const height = (text: string, width: number) => doc.font('r').fontSize(size).heightOfString(text, { width, lineGap: 2 });
      do {
        h =
          (q.figure ? figureHeight * figureScale + 14 : 0) +
          height(q.question, 470) +
          (inline ? 24 : q.choices.reduce((n, c) => n + height(c, 444) + 9, 0)) +
          45;
        if (h < 639) break;
        size -= 0.4;
      } while (size >= 8.3);
      if (h >= 639) throw new BadRequestException(i + 1 + '. soru bir sayfaya sığmıyor. Metni kısalt.');
      if (y + h > 777) next();
      pages.push(page);
      doc.roundedRect(40, y, 28, 24, 7).fill('#E6EEFF');
      doc
        .font('b')
        .fontSize(11)
        .fillColor(blue)
        .text(String(i + 1), 40, y + 5, { width: 28, align: 'center' });
      doc
        .font('r')
        .fontSize(size)
        .fillColor(navy)
        .text(q.question, 82, y + 3, { width: 470, lineGap: 2 });
      y = doc.y + 15;
      if (q.figure) {
        placeFigure(doc, q.figure, y);
        y += figureHeight * figureScale + 14;
      }
      if (inline) {
        for (const [j, c] of q.choices.entries()) {
          const x = 82 + 94 * j;
          doc
            .font('b')
            .fontSize(size)
            .fillColor(blue)
            .text(letters[j] + ')', x, y, { lineBreak: false });
          doc
            .font('r')
            .fillColor(navy)
            .text(c, x + 20, y, { lineBreak: false });
        }
        y += 24;
      } else
        for (const [j, c] of q.choices.entries()) {
          doc
            .font('b')
            .fontSize(size)
            .fillColor(blue)
            .text(letters[j] + ')', 82, y);
          doc.font('r').fillColor(navy).text(c, 107, y, { width: 444, lineGap: 2 });
          y = doc.y + 9;
        }
      doc
        .moveTo(82, y + 3)
        .lineTo(552, y + 3)
        .stroke('#DAE3ED');
      y += 25;
    }
    doc.end();
    await complete;
    return pages;
  } catch (e) {
    doc.destroy();
    output.destroy();
    await complete.catch(() => {});
    throw e;
  }
}

@Controller('studio')
@Auth()
export class StudioController {
  constructor(
    private readonly db: PrismaService,
    private readonly ai: AiGateway,
    private readonly storage: StorageService,
  ) {}
  private running = false;
  private last: 'idle' | 'partial' | 'done' | 'failed' = 'idle';

  @Get('index')
  @Auth('ADMIN')
  indexStatus() {
    return { ...summary(), running: this.running, last: this.last };
  }

  @Post('index')
  @Auth('ADMIN')
  @HttpCode(202)
  @Limit(2, 3600)
  refresh() {
    if (!this.running) {
      this.running = true;
      const worker = spawn(process.execPath, [path.resolve(import.meta.dirname, '../scripts/research.mjs'), '--refresh'], {
        windowsHide: true,
        stdio: 'ignore',
      });
      worker.once('error', () => {
        this.running = false;
        this.last = 'failed';
      });
      worker.once('exit', (code) => {
        this.running = false;
        this.last = code === 0 ? 'done' : code === 2 ? 'partial' : 'failed';
        summary(true);
      });
    }
    return { running: true };
  }
  @Post('research')
  @HttpCode(200)
  @Limit(60, 60)
  inspect(@Body() body: unknown) {
    return research(parse(selection, body));
  }

  @Post('generate')
  @HttpCode(200)
  @Limit(40, 3600)
  async generate(@Me() user: User, @Body() body: unknown, @Res({ passthrough: true }) res: Response) {
    const d = parse(make, body),
      info = research(d);
    const config = await this.ai.current(d.cloud);
    const stop = new AbortController();
    res.once('close', () => {
      if (!res.writableEnded) stop.abort();
    });
    const ref = info.program?.excerpt;
    const kind = chooseFigure(d.visual, d.topic + ' ' + d.notes, d.subject) ?? chooseFigure(d.visual, d.topic, d.subject);
    const atlas = d.layout !== undefined && (d.visual === 'auto' || d.visual === 'visual') && kind !== 'triangle';
    if (!atlas && !kind && d.visual === 'visual')
      throw new BadRequestException('Bu konu için uygun çizim bulunamadı. Soru görseli menüsünden bir tür seç.');
    if (!atlas && needsSource(d.subject, d.topic + ' ' + d.notes, kind, d.style)) {
      const questions = await verifiedQuestions(this.ai, config, stop.signal, user.id, { ...d, kind, choices: 5 });
      return { items: questions.map((q) => ({ ...item.parse(q), sources: q.sources })) };
    }
    const basic =
      !kind &&
      d.subject === 'Matematik' &&
      /^denklemler?$/i.test(d.topic) &&
      ['Karışık', 'İşlem'].includes(d.style) &&
      !d.notes.trim();
    const instructions = [
      d.year + ' ' + d.exam + ' / ' + d.subject + ' / ' + d.topic + ' / ' + DIFFICULTIES[d.difficulty] + ' / ' + d.style,
      ref ? 'Seçilen yılın MEB belgesindeki ilgili kesit: ' + ref : 'MEB eşleşmesi bulunamadı. Müfredata uyum iddiasında bulunma.',
      'Geçmiş sınavlarda metin eşleşmesi olan sayfa sayısı ' +
        info.matched +
        '. Soru biçimi ipuçları: ' +
        info.patterns.map(([label, n]) => label + ' ' + n).join(', '),
      (kind && !atlas) || (atlas && quantitativeTheme(themeFor(d.subject, d.topic)))
        ? ''
        : basic
          ? 'Denklem parametrelerini seç. Soru ve çözüm bu verilerden üretilecek.'
          : 'Tek doğru yanıt ve beş farklı çeldirici yaz. İşlemleri kontrol et. Çözüm en fazla üç kısa cümle olsun. Seçenekler karıştırılacak.',
      d.exam === 'YDT' ? 'Soru ve şıklar İngilizce, açıklama Türkçe.' : 'Türkçe yaz.',
      d.notes ? 'Ek tercih: ' + d.notes : '',
      d.previous.length ? 'Şu soruların tekrarından kaçın: ' + d.previous.slice(-10).join(' | ') : '',
    ]
      .filter(Boolean)
      .join('\n');
    if (atlas) {
      const theme = themeFor(d.subject, d.topic);
      const prior = d.previousFigures.filter((f) => f.kind === 'illustration' && f.theme === theme && f.topic === d.topic);
      const variant = (i: number) => (d.layout === -1 ? (prior.length + i) % 6 : d.layout!);
      if (quantitativeTheme(theme)) {
        const layouts = Array.from({ length: d.count }, (_, i) => alternatives(theme)[variant(i)]);
        const request = {
          messages: [
            {
              role: 'system',
              content:
                'Sınav soruları için sayısal parametre seç. Her düzen için a (2-8), b (2-7), c (1-5) ver. Kolay sorularda küçük, zor sorularda büyük ve farklı değerler seç.',
            },
            { role: 'user', content: instructions + '\nDüzenler: ' + layouts.join(', ') },
          ],
          response_format: {
            type: 'json_schema',
            json_schema: {
              name: 'parameters',
              strict: true,
              schema: {
                type: 'object',
                additionalProperties: false,
                properties: {
                  items: {
                    type: 'array',
                    minItems: d.count,
                    maxItems: d.count,
                    items: {
                      type: 'object',
                      additionalProperties: false,
                      properties: {
                        a: { type: 'integer', minimum: 2, maximum: 8 },
                        b: { type: 'integer', minimum: 2, maximum: 7 },
                        c: { type: 'integer', minimum: 1, maximum: 5 },
                      },
                      required: ['a', 'b', 'c'],
                    },
                  },
                },
                required: ['items'],
              },
            },
          },
          temperature: 0.8,
          chat_template_kwargs: { enable_thinking: false },
        };
        const raw = await this.ai.generate(config, request, stop.signal, user.id, 'quiz');
        let values: unknown;
        try {
          values = JSON.parse(raw);
        } catch {}
        const params = z
          .object({
            items: z.array(
              z.object({ a: z.number().int().min(2).max(8), b: z.number().int().min(2).max(7), c: z.number().int().min(1).max(5) }),
            ),
          })
          .safeParse(values);
        const seen = new Set(prior.map((f) => JSON.stringify(drawFigure(f))));
        return {
          items: layouts.map((_, i) => {
            const p = params.data?.items[i];
            const seed = p ? p.a - 2 + 7 * (p.b - 2) + 42 * (p.c - 1) : randomInt(210);
            for (let shift = 0; shift < (d.layout === -1 ? 6 : 1); shift++)
              for (let j = 0; j < 210; j++) {
                const f = illustration(theme, (variant(i) + shift) % 6, (seed + j * 43) % 210, d.topic);
                const key = JSON.stringify(drawFigure(f));
                if (seen.has(key)) continue;
                seen.add(key);
                return item.parse(illustratedTask(f, randomInt(5)));
              }
            throw new BadRequestException('Bu çizimin farklı örnekleri tükendi. Karışık seçimini veya başka bir görseli dene.');
          }),
        };
      }
      const verified = needsSource(d.subject, d.topic + ' ' + d.notes, undefined, d.style);
      const questions: PracticeItem[] = verified
        ? await verifiedQuestions(this.ai, config, stop.signal, user.id, { ...d, choices: 5 })
        : await generateText(this.ai, config, stop.signal, user.id, {
            ...d,
            basic: false,
            instructions:
              instructions +
              '\nKısa bir metin veya örnek (en fazla 160 karakter), ardından yeni satırda soru kökü yaz. Görsel düzenler: ' +
              Array.from({ length: d.count }, (_, i) => alternatives(theme)[variant(i)]).join(', '),
          });
      return {
        items: await Promise.all(
          questions.map(async (q, i) => {
            const original = q.question.trim();
            let split = original.indexOf('\n');
            if (split < 15 || split > 214) {
              const boundary = original.slice(0, 211).search(/[.!?]\s+(?=[^.!?]*[?]?$)/);
              split = original.length <= 214 ? original.length : boundary > 15 ? boundary + 1 : original.lastIndexOf(' ', 211);
            }
            if (split < 1) split = Math.min(180, original.length);
            const copy = original.slice(0, split);
            const rest = original.slice(split).trim();
            const result = item.parse({
              ...q,
              question:
                rest.length >= 6
                  ? rest
                  : rest
                    ? original
                    : d.exam === 'YDT'
                      ? 'Choose the correct answer to the question in the image.'
                      : 'Görseldeki sorunun doğru yanıtı hangisidir?',
              figure: illustration(theme, variant(i), 0, d.topic, copy),
            });
            return q.sources ? remember({ ...result, sources: q.sources }) : result;
          }),
        ),
      };
    }
    if (kind) {
      const items = await generateFigures(this.ai, config, stop.signal, user.id, 'quiz', {
        kind,
        topic: d.topic,
        english: d.exam === 'YDT',
        count: d.count,
        choices: 5,
        previous: d.previousFigures,
        scene: d.scene ?? sceneIn(d.notes),
        prompt: instructions,
      });
      return { items: items.map((q) => item.parse(q)) };
    }
    const items = await generateText(this.ai, config, stop.signal, user.id, { ...d, basic, instructions });
    return { items: items.map((q) => item.parse(q)) };
  }

  @Awards()
  @Post('save')
  @Limit(20, 3600)
  async store(@Me() u: User, @Body() body: unknown) {
    const d = parse(save, body);
    for (const [i, q] of d.items.entries()) {
      const checked = d.subject === 'Matematik' ? checkLinear(q) : null;
      if (checked && !checked.valid) throw new BadRequestException(i + 1 + '. sorudaki doğru seçenek denklemi sağlamıyor.');
    }
    const citations = await Promise.all(d.items.map((q) => citation(q)));
    const temp = path.join(uploadTmp, randomUUID() + '.pdf');
    try {
      const pages = await render(d, temp);
      const saved = await this.storage.savePdf({ path: temp });
      try {
        const result = await this.db.resource.create({
          data: {
            ownerId: u.id,
            title: d.title,
            subject: d.subject,
            topic: d.topic,
            exam: d.exam,
            year: d.year,
            kind: 'BRANS_DENEMESI',
            difficulty: d.difficulty,
            description: 'BiSoru Soru Atölyesi · ' + d.style + ' · Çözümler test sonunda görünür.',
            questionCount: d.items.length,
            choiceCount: 5,
            fileKey: saved.key,
            fileSize: (await stat(path.join(env.storageDir, saved.key))).size,
            pageCount: saved.pageCount,
            questions: {
              create: d.items.map((q, i) => ({
                number: i + 1,
                subject: d.subject,
                topic: d.topic,
                answer: q.answer,
                explanation: [q.explanation, citations[i]].filter(Boolean).join('\n\n'),
                page: pages[i],
              })),
            },
          },
          select: { id: true },
        });
        return result;
      } catch (e) {
        await this.storage.remove(saved.key);
        throw e;
      }
    } finally {
      await rm(temp, { force: true });
    }
  }
}
