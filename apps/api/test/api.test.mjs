import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startDb } from '../scripts/db.mjs';

const root = path.resolve(import.meta.dirname, '..');
const storage = mkdtempSync(path.join(os.tmpdir(), 'bisoru-'));
Object.assign(process.env, { DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:5439/postgres?sslmode=disable', DB_POOL: '1', STORAGE_DIR: storage, WEB_ORIGIN: 'http://localhost:3000', SMTP_URL: '' });
let pg, app, url, db, pdf;

function client() {
  let cookie = '';
  return async (method, route, body, headers = {}) => {
    const form = body instanceof FormData;
    const res = await fetch(url + route, { method, headers: { cookie, ...(body && !form && { 'content-type': 'application/json' }), ...headers }, body: form ? body : body && JSON.stringify(body) });
    const set = res.headers.getSetCookie()[0];
    if (set) cookie = set.split(';')[0];
    const type = res.headers.get('content-type') ?? '';
    return { status: res.status, headers: res.headers, data: type.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer()) };
  };
}
const join = async (username) => {
  const c = client();
  const r = await c('POST', '/auth/register', { email: `${username}@ornek.test`, username, name: username, password: 'uzun-bir-sifre', consent: true });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return Object.assign(c, { id: r.data.id });
};
const upload = async (c, bytes = pdf, fields = { title: 'Benim testim', subject: 'Fizik' }) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  f.set('file', new Blob([bytes]), 'a.pdf');
  return c('POST', '/resources', f);
};

before(async () => {
  pg = await startDb({ dir: 'memory://', port: 5439 });
  for (const m of readdirSync(path.join(root, 'prisma/migrations')).filter((x) => /^\d/.test(x))) await pg.db.exec(readFileSync(path.join(root, 'prisma/migrations', m, 'migration.sql'), 'utf8'));
  await import('../scripts/seed.mjs');
  const { createApp } = await import('../dist/app.js');
  const { PrismaService } = await import('../dist/prisma.service.js');
  app = await createApp(false);
  await app.listen(0, '127.0.0.1');
  url = `http://127.0.0.1:${app.getHttpServer().address().port}/api`;
  db = app.get(PrismaService);
  pdf = readFileSync(path.join(storage, (await db.resource.findFirst()).fileKey));
});
after(async () => { await app?.close(); await pg?.stop(); rmSync(storage, { recursive: true, force: true }); });

test('üyelik: kayıt, tekrar, hatalı giriş, çıkış', async () => {
  assert.equal((await client()('POST', '/auth/guest')).status, 404, 'normal sunucuda misafir girişi kapalı');
  const a = await join('ayse');
  assert.equal((await a('GET', '/auth/me')).data.user.username, 'ayse');
  const other = client();
  const dup = await other('POST', '/auth/register', { email: 'ayse@ornek.test', username: 'baska', name: 'Baska', password: 'uzun-bir-sifre', consent: true });
  assert.equal(dup.status, 409);
  assert.equal((await other('POST', '/auth/login', { email: 'ayse@ornek.test', password: 'yanlis-sifre' })).status, 401);
  assert.equal((await other('POST', '/auth/login', { email: 'yok@ornek.test', password: 'yanlis-sifre' })).status, 401);
  assert.equal((await a('POST', '/auth/logout')).status, 200);
  assert.equal((await a('GET', '/auth/me')).data.user, null);
  assert.equal((await a('GET', '/stats')).status, 401);
});

test('CSRF: yabancı kaynaktan yazma isteği reddedilir', async () => {
  const c = await join('csrf');
  assert.equal((await c('PATCH', '/auth/me', { name: 'Kotu' }, { origin: 'https://kotu.example' })).status, 403);
  assert.equal((await c('PATCH', '/auth/me', { name: 'Iyi Isim' }, { origin: 'http://localhost:3000' })).status, 200);
  assert.equal((await c('PATCH', '/auth/me', { role: 'ADMIN' })).data.role, 'STUDENT');
});

test('PDF yükleme: sahte dosya reddi, veri izolasyonu, Range', async () => {
  const [a, b] = [await join('mehmet'), await join('zeynep')];
  assert.equal((await upload(a, Buffer.from('merhaba'))).status, 400);
  assert.equal((await upload(a, Buffer.from('%PDF-1.7 bozuk'))).status, 400);
  const r = await upload(a);
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.visibility, 'PRIVATE');
  assert.ok(r.data.pageCount >= 4);
  for (const p of ['', '/file']) assert.equal((await b('GET', `/resources/${r.data.id}${p}`)).status, 404);
  assert.equal((await b('GET', `/solve/${r.data.id}`)).status, 404);
  assert.equal((await b('PUT', `/solve/${r.data.id}/annotations/1`, { shapes: [] })).status, 404);
  assert.equal((await b('DELETE', `/resources/${r.data.id}`)).status, 404);
  assert.ok(!(await b('GET', '/resources?q=Benim')).data.items.length);
  const part = await a('GET', `/resources/${r.data.id}/file`, undefined, { range: 'bytes=0-4' });
  assert.equal(part.status, 206);
  assert.equal(part.data.toString(), '%PDF-');
  // Büyük kitap yüzlerce parça ister, genel istek sınırına takılmamalı.
  for (let i = 0; i < 700; i += 50) await Promise.all(Array.from({ length: 50 }, () => a('GET', `/resources/${r.data.id}/file`, undefined, { range: 'bytes=0-9' })));
  assert.equal((await a('GET', `/resources/${r.data.id}/file`, undefined, { range: 'bytes=0-9' })).status, 206);
});

test('çözme akışı: çizim, cevap, puan, yanlış defteri, istatistik', async () => {
  const c = await join('deniz');
  const { items } = (await c('GET', '/resources?subject=Matematik')).data;
  const id = items[0].id;
  assert.equal((await c('GET', `/resources/${id}`)).data.questions, undefined, 'anahtar sızmamalı');
  assert.ok(!('answer' in (await c('GET', `/solve/${id}`)).data.questions[0]));
  const shapes = [{ id: 's1', t: 'pen', c: '#2563EB', w: 2, p: [1, 2, 3, 4] }, { id: 's2', t: 'text', c: '#0F172A', s: 14, x: 5, y: 6, text: 'not' }];
  assert.equal((await c('PUT', `/solve/${id}/annotations/2`, { shapes })).status, 200);
  assert.equal((await c('PUT', `/solve/${id}/annotations/2`, { shapes: [{ id: 'x', t: 'script' }] })).status, 400);
  await c('PUT', `/solve/${id}/workspace`, { lastPage: 3, bookmarks: [2] });
  const at = (await c('POST', `/solve/${id}/attempts`, {})).data;
  assert.equal((await c('POST', `/solve/${id}/attempts`, {})).data.id, at.id, 'ikinci başlatma aynı denemeyi verir');
  const answer = (number, choice) => ({ number, choice, flagged: false, seconds: 5, page: 1 });
  assert.equal((await c('PUT', `/attempts/${at.id}`, { elapsedSec: 99999, answers: [answer(1, 'C'), answer(2, 'A')] })).status, 200);
  const xp=async()=> (await c('GET','/missions')).data;
  assert.equal((await xp()).answerXp,10);
  const save=choice=>c('PUT','/attempts/'+at.id,{elapsedSec:99999,answers:[answer(1,choice),answer(1,choice)]});
  await save(null);await save('C');
  assert.equal((await xp()).answerXp,10);
  const again = (await c('GET', `/solve/${id}`)).data;
  assert.equal(again.workspace.lastPage, 3);
  assert.deepEqual(again.annotations[0].shapes, shapes);
  assert.equal(again.attempt.answers.length, 2);
  await Promise.all([c('POST', `/attempts/${at.id}/finish`, {}), c('POST', `/attempts/${at.id}/finish`, {})]);
  const res = (await c('GET', `/attempts/${at.id}`)).data;
  assert.deepEqual([res.correct, res.wrong, res.blank, res.net], [1, 1, 8, 0.75]);
  assert.equal((await c('PUT', `/attempts/${at.id}`, { elapsedSec: 1, answers: [] })).status, 409);
  const profile=(await c('GET','/users/deniz')).data;
  assert.equal(profile.badges.length,56);
  assert.equal(profile.badges.find(b=>b.id==='ilk-test').earned,true);
  assert.equal(profile.badges.find(b=>b.id==='tam-isabet').earned,false);
  assert.equal((await client()('GET','/users/deniz')).data.badges,undefined);
  await db.user.update({where:{id:c.id},data:{isPrivate:false}});
  const pub=(await client()('GET','/users/deniz')).data;
  assert.ok(pub.badges.every(b=>b.current===null));
  const mistakes = (await c('GET', '/mistakes')).data.items;
  assert.equal(mistakes.length, 9);
  assert.ok(mistakes.every((m) => m.wrongCount === 1));
  const m2 = mistakes.find((m) => m.number === 2);
  assert.equal((await c('GET', '/home')).data.dueMistakes, 9);
  const rev = (await c('POST', `/mistakes/${m2.id}/review`, { choice: 'D' })).data;
  assert.equal(rev.correct, true);
  assert.equal((await c('GET', '/home')).data.dueMistakes, 8);
  const stats = (await c('GET', '/stats')).data;
  assert.equal(stats.today.answered, 3);
  assert.ok(stats.today.seconds < 60, 'çalışma süresi şişirilememeli');
  assert.equal(stats.today.streak, 1);
  assert.equal(stats.finished[0].net, 0.75);
});

test('sonradan eklenen anahtar eski denemeyi puanlar', async () => {
  const c = await join('elif');
  const { id } = (await upload(c)).data;
  assert.equal((await c('PUT', `/resources/${id}/key`, { questionCount: 3 })).status, 200);
  const at = (await c('POST', `/solve/${id}/attempts`, {})).data;
  await c('PUT', `/attempts/${at.id}`, { elapsedSec: 1, answers: [{ number: 1, choice: 'A', flagged: true, seconds: 1, page: 2 }] });
  await c('POST', `/attempts/${at.id}/finish`, {});
  assert.equal((await c('GET', `/attempts/${at.id}`)).data.scored, false);
  assert.equal((await c('PUT', `/resources/${id}/key`, { questionCount: 3, key: 'ABCD' })).status, 400);
  assert.equal((await c('PUT', `/resources/${id}/key`, { questionCount: 3, key: 'BBC', sections: [{ subject: 'Kimya', topic: 'Mol', from: 1, to: 3 }] })).status, 200);
  const r = (await c('GET', `/attempts/${at.id}`)).data;
  assert.deepEqual([r.scored, r.wrong, r.blank, r.net], [true, 1, 2, -0.25]);
  await c('PUT', `/resources/${id}/key`, { questionCount: 3, key: 'BBC' });
  const ms = (await c('GET', '/mistakes')).data.items;
  assert.deepEqual(ms.map((m) => m.wrongCount), [1, 1, 1]);
  assert.equal(ms[0].page, 2);
});

test('forum: oy, itibar, en iyi cevap, bildirim, gizli kaynak adı', async () => {
  const [a, b] = [await join('soran'), await join('cevaplayan')];
  const { id: resourceId } = (await upload(a)).data;
  const f = new FormData();
  for (const [k, v] of Object.entries({ category: 'matematik', title: 'Bu soru nasıl çözülür?', body: 'Takıldım $x^2$', resourceId, page: '1', questionNumber: '2' })) f.set(k, v);
  const t = (await a('POST', '/forum/threads', f)).data.id;
  assert.ok(t);
  assert.equal((await b('GET', `/forum/threads/${t}`)).data.source, null);
  assert.equal((await a('GET', `/forum/threads/${t}`)).data.source.questionNumber, 2);
  const list = async (c, query) => (await c('GET', '/forum/threads?' + query)).data;
  const unanswered = await list(a, 'scope=mine&status=unanswered');
  assert.deepEqual(unanswered.counts, { matematik: 1 });
  assert.equal(unanswered.items[0].following, true);
  assert.equal((await list(b, 'scope=following')).total, 0);
  assert.equal((await list(b, 'q=%40soran')).items[0].following, false);
  assert.equal((await list(a, 'scope=mine&image=1')).total, 0);
  const cm = (await b('POST', `/forum/threads/${t}/comments`, { body: 'Şöyle @soran bak' })).data.id;
  assert.equal((await list(a, 'scope=mine&status=unanswered')).total, 0);
  assert.equal((await list(a, 'sort=unsolved&scope=mine')).total, 1);
  assert.equal((await a('GET', '/forum/notifications')).data.unread, 1);
  assert.equal((await b('POST', '/forum/vote', { type: 'comment', id: cm, value: 1 })).status, 400);
  await a('POST', '/forum/vote', { type: 'comment', id: cm, value: 1 });
  await a('POST', '/forum/vote', { type: 'comment', id: cm, value: 1 });
  assert.equal((await b('POST', `/forum/threads/${t}/accept`, { commentId: cm })).status, 403);
  await a('POST', `/forum/threads/${t}/accept`, { commentId: cm });
  assert.equal((await list(a, 'sort=top&status=solved&category=matematik')).items[0].id, t);
  assert.equal((await b('GET', '/auth/me')).data.user.reputation, 25);
  const self=(await b('GET','/auth/me')).data.user;
  const badges=(await b('GET','/users/'+self.username)).data.badges;
  assert.ok(badges.find(b=>b.id==='yardimci').earned);
  assert.equal(badges.find(b=>b.id==='rehber').current,1);
  const open = (await a('GET', `/solve/${resourceId}`)).data.threads[0];
  assert.deepEqual([open.replies, open.solved, open.questionNumber], [1, true, 2]);
  assert.equal((await b('DELETE', `/forum/threads/${t}`)).status, 403);
  await b('DELETE', '/forum/comments/' + cm);
  assert.equal((await list(a, 'scope=mine&status=unanswered')).total, 1);
  await a('DELETE', '/forum/threads/' + t);
  assert.deepEqual((await list(a, 'scope=mine')).counts, {});
  assert.equal((await b('GET', '/users/soran')).data.name, undefined, 'gizli profil');
});

test('yayın onayı, şikâyet ve yetkiler', async () => {
  const [u, s] = [await join('uye'), await join('yonetici')];
  assert.equal((await u('GET', '/admin/overview')).status, 403);
  await db.user.update({ where: { id: s.id }, data: { role: 'ADMIN' } });
  const { id } = (await upload(u)).data;
  assert.equal((await s('GET', `/resources/${id}/file`)).status, 404, 'yönetici özel PDF açamaz');
  await u('POST', `/resources/${id}/submit`, { license: 'Kendi hazırladığım ders notu', confirm: true });
  assert.equal((await s('GET', `/resources/${id}/file`)).status, 200);
  await s('POST', `/admin/resources/${id}`, { publish: true });
  assert.equal((await client()('GET', `/resources/${id}`)).status, 200);
  assert.equal((await s('POST', `/admin/users/${u.id}`, { role: 'ADMIN' })).status, 403);
  await s('POST', `/admin/users/${u.id}`, { banned: true });
  assert.equal((await u('GET', '/auth/me')).data.user, null);
});

test('yönetim paneli üyeleri düzenler, izinli PDF yayımlar ve anahtar değerlerini gizler', async () => {
  const [admin, member] = [await join('panel_admin'), await join('panel_uye')];
  await db.user.update({ where: { id: admin.id }, data: { role: 'ADMIN' } });
  assert.equal((await member('POST', '/auth/demo-access', { code: '1234' })).status, 404);
  assert.equal((await member('GET', '/admin/api-keys')).status, 403);
  assert.equal((await member('POST', '/admin/resources')).status, 403);
  const keys = await admin('GET', '/admin/api-keys');
  assert.equal(keys.status, 200);
  assert.deepEqual(Object.keys(keys.data).sort(), ['installed', 'items', 'localRef', 'openAiConfigured']);
  assert.ok(keys.data.items.some(row => row.action === 'api.kontrol' && row.target === 'OpenAI'));
  assert.equal((await admin('POST', '/admin/users/' + admin.id, { name: 'Deneme' })).status, 403);
  const route = '/admin/users/' + member.id;
  assert.equal((await admin('POST', route, { username: 'panel_admin' })).status, 409);
  assert.equal((await admin('POST', route, { role: 'SUPERADMIN' })).status, 403);
  assert.equal((await admin('POST', route, { username: 'panel_yeni', name: 'Yeni Ad', examType: 'AYT', email: 'yeni@ornek.test' })).status, 200);
  assert.equal((await member('GET', '/auth/me')).data.user, null);
  const result = (await admin('GET', '/admin/users?q=panel_yeni')).data;
  assert.equal(result.total, 1);
  assert.equal(result.items[0].examType, 'AYT');
  assert.equal(result.items[0].passwordHash, undefined);
  const f = new FormData();
  f.set('file', new Blob([pdf]), 'test.pdf');
  f.set('title', 'Yönetici notu');
  assert.equal((await admin('POST', '/admin/resources', f)).status, 400);
  f.set('license', 'Kendi hazırladığım notlar');
  f.set('confirm', 'true');
  const published = await admin('POST', '/admin/resources', f);
  assert.equal(published.status, 201);
  assert.equal(published.data.visibility, 'PUBLIC');
  assert.equal((await client()('GET', '/resources/' + published.data.id + '/file')).status, 200);
  assert.equal((await admin('GET', '/admin/resources?q=notu')).data.items.some(r => r.id === published.data.id), true);
});

test('şifre yenileme jetonu tek kullanımlıktır, hesap silinir', async () => {
  const c = await join('silinen');
  const { sha } = await import('../dist/auth.controller.js');
  await db.emailToken.create({ data: { tokenHash: sha('jeton'), userId: c.id, kind: 'RESET', expiresAt: new Date(Date.now() + 60_000) } });
  assert.equal((await c('POST', '/auth/reset', { token: 'jeton', password: 'yepyeni-bir-sifre' })).status, 200);
  assert.equal((await c('POST', '/auth/reset', { token: 'jeton', password: 'yepyeni-bir-sifre' })).status, 400);
  assert.equal((await c('GET', '/auth/me')).data.user, null, 'eski oturum kapanır');
  await c('POST', '/auth/login', { email: 'silinen@ornek.test', password: 'yepyeni-bir-sifre' });
  assert.equal((await c('DELETE', '/auth/me', { password: 'yanlis' })).status, 400);
  assert.equal((await c('DELETE', '/auth/me', { password: 'yepyeni-bir-sifre' })).status, 200);
  assert.equal(await db.user.count({ where: { id: c.id } }), 0);
});

test('ana sayfa ve günün sorusu cevabı sızdırmaz', async () => {
  const c = client();
  const h = (await c('GET', '/home')).data;
  assert.equal(h.exams.length >= 2, true);
  assert.equal(h.daily.result, null);
  assert.equal('answer' in h.daily, false);
  assert.ok((await c('POST', '/daily', { choice: 'A' })).data.explanation);
});


test('AI: oturum, kişisel soru erişimi, ipucu ve alıştırma denetimi', async () => {
  const c = await join('zeka'), other = await join('diger');
  const { LocalModel } = await import('../dist/local-model.service.js');
  const model = app.get(LocalModel);
  const original = model.generate;
  const prompts = [];
  model.generate = async ({ messages }) => { prompts.push(messages.at(-1).content); return 'Bir örnek yanıt'; };
  try {
    assert.equal((await client()('POST', '/ai/ask', { task: 'solve', prompt: 'test' })).status, 401);
    assert.equal((await c('POST', '/ai/ask', { task: 'solve' })).status, 400);
    assert.equal((await c('POST', '/ai/ask', { task: 'solve', image: 'https://example.com/image.jpg' })).status, 400);
    assert.equal((await c('POST', '/ai/ask', { task: 'chat', prompt: 'x', history: [{ role: 'system', text: 'x' }] })).status, 400);
    const r = (await c('GET', '/resources?subject=Matematik')).data.items[0];
    const attempt = (await c('POST', '/solve/' + r.id + '/attempts', {})).data;
    await c('POST', '/attempts/' + attempt.id + '/finish', {});
    const m = (await c('GET', '/mistakes')).data.items.find(item => item.number === 2);
    const data = { task: 'solve', prompt: 'Sorum', mistakeId: m.id };
    assert.equal((await other('POST', '/ai/ask', data)).status, 404);
    assert.equal(prompts.length, 0);
    assert.equal((await c('POST', '/ai/ask', { ...data, task: 'hint' })).status, 200);
    assert.ok(!prompts[0].includes('Cevap anahtarı'));
    assert.equal((await c('POST', '/ai/ask', data)).data.text, 'Bir örnek yanıt');
    assert.ok(prompts[1].includes('Cevap anahtarı D'));
    assert.equal((await c('POST', '/ai/ask', { task: 'quiz', prompt: 'test' })).status, 503);
    model.generate = async () => JSON.stringify({ items: [{question: '2+2?', distractors: ['2','3','5'], correct: '4', explanation: '2+2=4'}] });
    const spelling = (await c('POST', '/ai/ask', { task: 'quiz', prompt: 'TYT Türkçe yazım kuralları' })).data;
    assert.equal(spelling.exercises.length, 3);
    assert.ok(spelling.exercises.every(e => new Set(e.choices).size === 4 && 'ABCD'.includes(e.answer)));
    const item = (await c('POST', '/ai/ask', { task: 'similar', prompt: '1+1?' })).data.exercises[0];
    assert.equal(item.choices['ABCD'.indexOf(item.answer)], '4');
    model.generate=async()=>JSON.stringify({items:[{target:'Hipotenüs',n:1,k:1}]});
    const triangle=(await c('POST','/ai/ask',{task:'similar',prompt:'Dik üçgenler',visual:'auto'})).data.exercises[0];
    assert.deepEqual(triangle.figure,{kind:'triangle',a:3,b:4});
    assert.equal(triangle.choices['ABCD'.indexOf(triangle.answer)],'5');
    const spec={exam:'TYT',subject:'Geometri',topic:'Üçgenler',year:2027,from:1999,difficulty:'ORTA',legacy:true,style:'İşlem',count:1,notes:'',visual:'auto',cloud:false,previous:[]};
    const generated=(await c('POST','/studio/generate',spec)).data.items[0];
    assert.equal(generated.choices.length,5);
    assert.deepEqual(generated.figure,triangle.figure);
    const save={...spec,title:'Üçgenler testi',items:[generated]};
    const id=(await c('POST','/studio/save',save)).data.id;
    assert.equal((await c('GET','/resources/'+id+'/file')).status,200);
    assert.equal((await c('POST','/studio/save',{...save,items:[{...generated,figure:{kind:'triangle',a:0,b:-3}}]})).status,400);
    assert.equal((await c('POST','/studio/save',{...save,items:[{...generated,figure:{kind:'svg',src:'untrusted'}}]})).status,400);
  } finally { model.generate = original; }
});

test('Colab görevi oturumla sınırlıdır ve içerik günlüğe yazılmaz',async()=>{
const {LocalModel}=await import('../dist/local-model.service.js');
const {pending,finish}=await import('../dist/colab.js');
const records=[];const model=new LocalModel({audit:async(...args)=>records.push(args)});
const result=model.generate({messages:[{role:'user',content:'gizli soru'}]},new AbortController().signal,'one','solve');
const {id}=pending('one');
assert.ok(id);assert.equal(pending('two',id).id,null);
const reply={id,content:'yanıt verildi',prompt_tokens:5,completion_tokens:6};
assert.throws(()=>finish('two',reply));finish('one',reply);
assert.equal(await result,reply.content);assert.equal(pending('one').id,null);
assert.equal(records[0][1],'api.basarili');assert.doesNotMatch(JSON.stringify(records),/gizli soru|yanıt verildi/);
});

test('API merkezi anahtarları korur, modeli değiştirir ve istekleri sayar', async t => {
  const admin = await join('api_admin');
  const user = await join('api_ogrenci');
  await db.user.update({ where: { id: admin.id }, data: { role: 'ADMIN' } });
  const base = '/admin/ai';
  const value = 'sk-' + crypto.randomUUID();
  const existing = process.env.BISORU_VAULT_SECRET;
  process.env.BISORU_VAULT_SECRET = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64');
  t.after(() => { if (existing) process.env.BISORU_VAULT_SECRET = existing; else delete process.env.BISORU_VAULT_SECRET; });
  const fetchLocal = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', async (address, opts) => {
    if (address.startsWith(url)) return fetchLocal(address, opts);
    if (opts.headers.authorization !== 'Bearer ' + value) throw Error('kimlik');
    if (address.endsWith('/models')) return Response.json({data:[{id:'gpt-4.1-mini'}]});
    const body = JSON.parse(opts.body);
    if (body.store !== false || body.model !== 'gpt-4.1-mini' || body.max_completion_tokens !== 1300) throw Error('ayar');
    if (opts.body.includes('kota testi')) return new Response('gizli sağlayıcı yanıtı', {status:429});
    return Response.json({ choices: [{message:{content:'Deneme'}}], usage: {prompt_tokens:90, completion_tokens:15} });
  });
  const entry = { name: 'Test projesi', value };
  assert.equal((await user('GET', base)).status,403);
  assert.equal((await user('POST', base+'/keys',entry)).status,403);
  const added=await admin('POST', base+'/keys',entry);
  assert.equal(added.status,201);
  const id=added.data.id;
  assert.deepEqual(Object.keys(added.data),['id']);
  const row=await db.aiCredential.findUnique({where:{id}});
  assert.ok(row && !JSON.stringify(row).includes(value));
  assert.equal((await admin('POST',base+'/keys',{...entry,name:'Tekrar'})).status,409);
  assert.equal((await admin('POST',base+'/keys/'+id+'/test')).data.models[0],'gpt-4.1-mini');
  const config={model:'gpt-4.1-mini',keyId:id,maxTokens:1300,timeout:80};
  assert.equal((await admin('PUT',base+'/settings',{...config,timeout:0})).status,400);
  assert.equal((await admin('PUT',base+'/settings',config)).status,200);
  assert.equal((await user('GET','/ai/status')).data.cloud,true);
  const body={task:'chat',prompt:'deneme sorusu'};
  assert.equal((await user('POST','/ai/ask',body)).status,409);
  assert.equal((await user('POST','/ai/ask',{...body,cloud:true})).data.text,'Deneme');
  const failure=await user('POST','/ai/ask',{...body,cloud:true,prompt:'kota testi'});
  assert.equal(failure.status,503);
  const dashboard=(await admin('GET',base+'?days=30')).data;
  assert.equal(dashboard.series.length,30);
  assert.equal(dashboard.keys.find(k=>k.id===id).calls,2);
  assert.equal(dashboard.latest.find(r=>r.keyId===id && r.success).input,90);
  assert.ok(!JSON.stringify(dashboard).includes(value));
  assert.doesNotMatch(JSON.stringify(dashboard),/deneme sorusu|kota testi|gizli sağlayıcı|digest|secret/);
  assert.equal((await user('DELETE',base+'/keys/'+id)).status,403);
  assert.equal((await admin('DELETE',base+'/keys/env')).status,400);
  assert.equal((await admin('DELETE',base+'/keys/'+id)).status,200);
  assert.equal((await user('GET','/ai/status')).data.cloud,false);
  assert.equal(await db.aiCredential.count(),0);
  await t.test('Yerel model seçimi, kurulum denetimi ve soru üretimi',async t=>{
  const {LocalModel}=await import('../dist/local-model.service.js');
    const local=app.get(LocalModel);
    const ready=new Set(['Qwen3.5-4B']);
    t.mock.method(local,'installed',name=>ready.has(name));
    const used=[];
    t.mock.method(local,'generate',async (_request,_signal,_id,_task,_timeout,_usage,name)=>{
      used.push(name);
      return JSON.stringify({items:[{factor:3,offset:5,root:2}]});
    });
    const url='/admin/ai/settings';
    const original=(await admin('GET','/admin/ai')).data.config;
    const settings={keyId:null,model:'Qwen3.5-9B',maxTokens:2450,timeout:120};
    assert.equal((await user('PUT',url,settings)).status,403);
    assert.equal((await admin('PUT',url,settings)).status,400);
    assert.equal((await admin('PUT',url,{...settings,model:'unknown.gguf'})).status,400);
    ready.add('Qwen3.5-9B');
    assert.equal((await admin('PUT',url,{...settings,keyId:'env'})).status,400);
    assert.equal((await admin('PUT',url,{...settings,model:'gpt-4.1-mini'})).status,400);
    assert.deepEqual((await admin('GET','/admin/ai')).data.localModels,[...ready]);
    const spec={exam:'TYT',subject:'Matematik',year:2027,from:1999,topic:'Denklemler',difficulty:'ORTA',legacy:true,style:'İşlem',count:1,cloud:false,notes:'',previous:[]};
    for(const model of ['Qwen3.5-9B','Qwen3.5-4B']){
      assert.equal((await admin('PUT',url,{...settings,model})).status,200);
      assert.deepEqual((await user('GET','/ai/status')).data,{model,installed:true,cloud:false});
      assert.equal((await user('POST','/studio/generate',spec)).status,200);
    }
    assert.deepEqual(used,['Qwen3.5-9B','Qwen3.5-4B']);
    await db.aiSettings.update({where:{id:'tutor'},data:{model:original.model,maxTokens:original.maxTokens,timeout:original.timeout,keyId:original.keyId}});
  });
});

test('Soru Atölyesi ve topluluk kütüphanesi: özel taslak, yayın, kaydetme, çözüm ve geri çekme',async()=>{
 const [owner,viewer,admin]=[await join('testyazar'),await join('testokur'),client()];
 const {hashPassword}=await import('../dist/auth.controller.js');
 await db.user.create({data:{name:'Editör',username:'testeditor',email:'editor@ornek.test',passwordHash:await hashPassword('test-editor-password'),role:'ADMIN'}});
 assert.equal((await admin('POST','/auth/login',{email:'editor@ornek.test',password:'test-editor-password'})).status,200);
 const spec={exam:'TYT',subject:'Matematik',year:2027,from:1999,topic:'Denklemler',difficulty:'ORTA',legacy:true,style:'İşlem'};
 const q={question:'x + 2 = 4 ise x kaçtır?',choices:['1','2','3','4','5'],answer:'B',explanation:'Her iki taraftan 2 çıkardığımızda x = 2 olur.'};
 const data={...spec,title:'Özgün denklemler',items:[q]};
 assert.equal((await client()('POST','/studio/research',spec)).status,401);
 assert.equal((await owner('POST','/studio/save',{...data,items:[q,q]})).status,400);
 const result=await owner('POST','/studio/save',data);
 assert.equal(result.status,201);
 const id=result.data.id,route='/resources/'+id;
 const resource=(await owner('GET',route)).data;
 assert.equal(resource.visibility,'PRIVATE');assert.equal(resource.questions[0].answer,'B');
 assert.equal((await viewer('GET',route+'/file')).status,404);
 assert.equal((await viewer('PUT',route+'/save',{saved:true})).status,404);
 await owner('POST',route+'/submit',{license:'Özgün bir test hazırladım',confirm:true});
 assert.equal((await viewer('GET','/resources?scope=community&q=testyazar')).data.total,0);
 await admin('POST','/admin/resources/'+id,{publish:true});
 const list=(await viewer('GET','/resources?scope=community&q=%40testyazar')).data;
 assert.equal(list.items[0].author,'testyazar');
 assert.equal((await viewer('GET',route+'/file')).status,200);
 assert.equal((await viewer('PUT',route+'/save',{saved:true})).status,200);
 assert.equal((await viewer('GET','/resources?scope=saved')).data.total,1);
 assert.equal((await owner('GET','/resources?scope=saved')).data.total,0);
 const mine=(await owner('GET','/users/testyazar')).data.badges;
 assert.ok(mine.find(b=>b.id==='ilk-atolye').earned);
 assert.ok(mine.find(b=>b.id==='ilk-paylasim').earned);
 assert.ok((await viewer('GET','/users/testokur')).data.badges.find(b=>b.id==='ilk-kayit').earned);
 const solve=(await viewer('GET','/solve/'+id)).data;
 assert.equal(solve.questions[0].page,1);assert.equal(solve.questions[0].answer,undefined);assert.equal(solve.questions[0].explanation,undefined);
 const attempt=(await viewer('POST','/solve/'+id+'/attempts',{})).data;
 await viewer('PUT','/attempts/'+attempt.id,{elapsedSec:15,answers:[{number:1,choice:'B',flagged:false,seconds:15,page:1}]});
 await viewer('POST','/attempts/'+attempt.id+'/finish',{});
 const score=(await viewer('GET','/attempts/'+attempt.id)).data;
 assert.equal(score.correct,1);assert.equal(score.items[0].explanation,q.explanation);
 assert.equal((await owner('GET',route)).data.attempts.length,0);
 assert.equal((await viewer('POST',route+'/withdraw')).status,404);
 assert.equal((await owner('POST',route+'/withdraw')).status,200);
 assert.equal((await viewer('GET','/resources?scope=saved')).data.total,0);
 assert.ok((await viewer('GET','/users/testokur')).data.badges.find(b=>b.id==='ilk-kayit').earned);
 assert.ok((await owner('GET','/users/testyazar')).data.badges.find(b=>b.id==='ilk-paylasim').earned);
 assert.equal((await viewer('GET',route+'/file')).status,404);
 const uploadResult=await upload(owner,pdf,{title:'Kullanıcı paylaşımı',share:'true',license:'Özgün testimdir',confirm:'true'});
 assert.equal(uploadResult.data.visibility,'PENDING');
 assert.equal((await upload(owner,pdf,{title:'Hatalı',share:'true'})).status,400);
});

test('Atölye eksik denklem sonucunu şıklara ekler ve yanlış anahtarı düzeltir',async()=>{
 const {checkLinear}=await import('../dist/check-linear.js');
 const pair={question:'Birinci dereceden iki bilinmeyenli denklem x + 2y = 12 ve x - y = 3 eşitliğini sağlayan (x, y) çiftini bulun.',choices:['y=2, x=2','y=3, x=0','y=0, x=3','y=1, x=3','y=1, x=2'],answer:'A',explanation:'Deneme'};
 const result=checkLinear(pair);
 assert.equal(result.valid,false);
 assert.equal(result.item.choices[0],'(6, 3)');
 assert.equal(checkLinear(result.item).valid,true);
 const one=checkLinear({...pair,question:'2x - 5 = 7 ise x kaçtır?',choices:['3','5','6','8','9']});
 assert.equal(one.item.answer,'C');
 assert.equal(checkLinear(one.item).valid,true);
});
test('XP tek seferliktir, kutlamalar sekmeler arasında paylaşılır, gizli ve yasaklı üyeler sıralanmaz',async()=>{
 const {hashPassword}=await import('../dist/auth.controller.js');
 const password='ogrenci-test-password',passwordHash=await hashPassword(password);
 const login=async username=>{
   const email=username+'@ornek.test';
   const {id}=await db.user.create({data:{name:username,email,username,passwordHash}});
   const c=client();
   assert.equal((await c('POST','/auth/login',{email,password})).status,200);
   return Object.assign(c,{id});
 };
 const a=await login('ogrencia'),b=await login('ogrencib');
 assert.equal((await client()('GET','/leaderboard')).status,401);
 for(const c of [a,b]){
   const r=await c('POST','/daily',{choice:'A',xp:100000});
   assert.equal(r.status,200);
   assert.equal(r.headers.get('x-bisoru-progress'),'1');
   const claims=await Promise.all([c('POST','/progress/claim'),c('POST','/progress/claim')]);
   assert.deepEqual(claims.map(x=>x.data.unlocks.length).sort(),[0,2]);
   assert.equal(claims[0].data.level,2);
   assert.equal(claims[0].data.xp,125);
   await c('POST','/daily',{choice:'A'});
   assert.equal((await c('POST','/progress/claim')).data.unlocks.length,0);
 }
 const missions=(await a('GET','/missions')).data;
 assert.equal(missions.tasks.length,8);
 assert.equal(missions.answerXp,5);
 assert.equal(missions.taskXp,20);
 assert.equal(missions.experience.xp,125);
 assert.equal(missions.tasks.find(t=>t.id==='daily').done,true);
 assert.equal(missions.tasks.find(t=>t.id==='marathon').current,1);
 assert.equal((await a('GET','/leaderboard?period=year')).status,400);
 const board=async()=> (await a('GET','/leaderboard')).data;
 const privateRow=await board();
 assert.equal(privateRow.mine.rank,null);
 assert.equal(privateRow.mine.xp,125);
 assert.ok(!privateRow.items.some(i=>i.username.startsWith('ogrenci')));
 await db.user.updateMany({where:{id:{in:[a.id,b.id]}},data:{isPrivate:false}});
 const ranked=await board();
 const weekly=(await a('GET','/leaderboard?period=week')).data;
 assert.equal(weekly.league.rank,weekly.mine.rank);
 assert.equal(weekly.league.total,weekly.total);
 assert.equal(weekly.league.xp,weekly.mine.periodXp);
 assert.equal(weekly.league.promotionXp,weekly.items[0].xp);
 assert.deepEqual(ranked.league,weekly.league);
 const tied=ranked.items.filter(i=>i.username.startsWith('ogrenci'));
 assert.equal(tied.length,2);
 assert.ok(tied.every(i=>i.rank===ranked.mine.rank&&i.xp===125&&i.level===2));
 assert.ok(ranked.items.every((row,i)=>i===0||row.xp<=ranked.items[i-1].xp));
 await db.activityXp.create({data:{userId:a.id,key:'ancient',kind:'answer',xp:500,date:'2001-01-01',announced:true}});
 for(const period of ['week','month']){
   const data=(await a('GET','/leaderboard?period='+period)).data;
   assert.equal(data.mine.periodXp,125);
   assert.equal(data.mine.xp,625);
   assert.equal(data.items.find(i=>i.username==='ogrencia').xp,125);
   assert.equal(data.items.find(i=>i.username==='ogrencia').level,data.mine.level);
 }
 assert.equal((await board()).mine.periodXp,625);
 for(let i=0;i<3;i++) await a('POST','/pomodoro',{minutes:50});
 const complete=(await a('GET','/missions')).data;
 assert.equal(complete.taskXp,20+40+180);
 assert.equal((await a('GET','/missions')).data.taskXp,complete.taskXp);
 await db.user.update({where:{id:b.id},data:{bannedAt:new Date()}});
 assert.ok(!(await board()).items.some(i=>i.username==='ogrencib'));
});

test('Lig kapanışı eşitlik, gizlilik, eksik haftalar ve eşzamanlı tekrar',async()=>{
 const {periodDates,shiftDay}=await import('@bisoru/core');
 const {LeaguesService}=await import('../dist/leagues.service.js');
 const {hashPassword}=await import('../dist/auth.controller.js');
 const week=periodDates().week,first=shiftDay(week,-14),second=shiftDay(week,-7);
 const password='test-lig-hafta',passwordHash=await hashPassword(password);
 const people=[];
 for(const [i,xp] of [300,300,200,150,100,900,950,0].entries()){
   const username='ligtest'+i;
   const u=await db.user.create({data:{username,name:username,email:username+'@ornek.test',passwordHash,
     isPrivate:i===5,bannedAt:i===6?new Date():null,league:1}});
   people.push(u);
   if(xp)await db.activityXp.create({data:{userId:u.id,key:'test1',date:first,xp,kind:'answer'}});
 }
 await db.badgeAward.create({data:{userId:people[0].id,badgeId:'test',xp:50,earnedAt:new Date(second+'T00:00:00+03:00')}});
 await db.leagueClock.update({where:{id:1},data:{week:first}});
 await Promise.all([new LeaguesService(db).advance(week),new LeaguesService(db).advance(week)]);
 const records=await db.leagueResult.findMany({where:{week:first}});
 assert.equal(records.length,5);
 assert.equal(records.filter(r=>r.rank===1&&r.nextTier===2).length,2);
 assert.equal(records.find(r=>r.rank===5).nextTier,0);
 assert.equal((await db.user.findUnique({where:{id:people[0].id}})).league,3);
 assert.equal(await db.notification.count({where:{userId:people[0].id,link:'/liderlik'}}),2);
 assert.equal(await db.leagueResult.count({where:{week:second}}),1);
 const c=client();
 assert.equal((await c('POST','/auth/login',{email:people[0].email,password})).status,200);
 const current=(await c('GET','/leaderboard?period=week')).data;
 assert.equal(current.league.tier,3);
 assert.equal(current.league.rank,null);
 assert.equal(current.league.history.length,2);
 assert.equal(current.league.history[0].week,second);
 assert.equal(current.league.history[0].xp,50);
 assert.ok(!('userId' in current.league.history[0]));
 const all=(await c('GET','/leaderboard?period=all')).data;
 assert.equal(all.items.find(i=>i.username===people[0].username).league,3);
 assert.ok(!all.items.some(i=>i.username===people[5].username||i.username===people[6].username));
});

test('Görsellerde anahtar, veriler ve çizim tutarlı',async()=>{
 const {numericFigure,figureSchema,readTable,makeChart}=await import('../dist/visual-questions.js');
 const {drawFigure,figureAlt}=await import('@bisoru/core');
 const correct=q=>q.choices['ABCDE'.indexOf(q.answer)];
 for(const count of [4,5]){
   const balance=numericFigure('balance','Tek kutu',2,5,count);
   assert.equal(correct(balance),'5');
   const circuit=numericFigure('circuit','Akım',2,3,count);
   assert.equal(Number(correct(circuit)),circuit.figure.voltage/(circuit.figure.r1+circuit.figure.r2));
   const table=readTable({title:'Sayılar',first:'Kare',second:'Kök',rows:[1,2,3,4].map(n=>({label:String(n*n),value:String(n)}))},count,false);
   assert.ok(table.figure.rows.some(row=>row.join(' — ')===correct(table)));
   for(const kind of ['bars','line']){
     const chart=makeChart({title:'Sonuçlar',target:'Ortanca',rows:[850,920,760,880].map((value,i)=>({label:'Grup '+i,value}))},kind,count);
     assert.equal(correct(chart),'865');
     for(const q of [chart,balance,circuit,table,numericFigure('triangle','Alan',5,6,count)]){
       assert.equal(new Set(q.choices).size,count);
       assert.ok(figureSchema.safeParse(q.figure).success);
       assert.ok(figureAlt(q.figure).length>8);
       assert.ok(!JSON.stringify(drawFigure(q.figure)).includes('NaN'));
     }
   }
 }
 assert.equal(figureSchema.safeParse({kind:'bars',title:'A',labels:['X','Y','Z'],values:[1,2,3,4]}).success,false);
});

test('Görsel tasarımında hız grafiği ve organel tablosu',async()=>{
 const {generateFigures}=await import('../dist/visual-questions.js');
 const generate=(kind,topic,raw)=>generateFigures({generate:async()=>JSON.stringify({items:[raw]})},{},new AbortController().signal,'test','quiz',{kind,topic,choices:5,count:1,prompt:topic});
 const [motion]=await generate('line','Hareket',{title:'Bir aracın sürati (m/s)',target:'Açıklık',values:[12,8,15,20]});
 assert.equal(motion.choices['ABCDE'.indexOf(motion.answer)],'78');
 const [life]=await generate('table','Hücre ve organeller',{labels:['Ribozom','Koful','Lizozom','Mitokondri']});
 assert.deepEqual(life.figure.rows[1],['Ribozom','Protein sentezi']);
 assert.equal(life.choices.length,5);
});

test('Derse göre seçilen çizimler mini testlerde ve atölyede doğrulanır', async () => {
  const { SUBJECTS, bySubject, chooseFigure, drawFigure, figureAlt, topics, lessonKinds, exampleLesson } = await import('@bisoru/core');
  const { figureSchema, generateFigures } = await import('../dist/visual-questions.js');
  const { lessonSpec } = await import('../dist/lesson-questions.js');
  for (const subject of SUBJECTS.filter(s => s !== 'Karma')) {
    assert.ok(bySubject[subject]?.length, subject);
    for (const kind of bySubject[subject]) assert.equal(chooseFigure('auto', topics[kind], subject), kind);
  }
  for (const kind of lessonKinds) {
    const topic = topics[kind];
    const {pool} = lessonSpec(kind,topic);
    const raw = {n:3,k:2,t:5,focus:pool[0],gap:2};
    const mock = {generate: async () => JSON.stringify({items:[raw,raw]})};
    assert.equal(figureSchema.safeParse(exampleLesson(kind)).success,true,kind);
    for (const choices of [4,5]) {
      const items = await generateFigures(mock,{},new AbortController().signal,'test','quiz',{kind,topic,count:2,choices,prompt:topic});
      assert.notDeepEqual(items[0].figure,items[1].figure);
      const previous = items.map(q => figureSchema.parse(q.figure));
      const next = await generateFigures(mock,{},new AbortController().signal,'test','quiz',{kind,topic,count:2,choices,prompt:topic,previous});
      for (const item of next) for (const original of previous) assert.notDeepEqual(item.figure,original);
      for(const q of items) {
        const f=figureSchema.parse(q.figure);
        assert.equal(f.kind,kind);
        assert.ok(figureAlt(f).length>10);
        assert.doesNotMatch(JSON.stringify(drawFigure(f)),/NaN|Infinity|undefined/);
        assert.equal(new Set(q.choices).size,choices);
        const correct=q.choices['ABCDE'.indexOf(q.answer)];
        assert.ok(correct && !f.labels.includes(correct));
        if(kind==='forces') assert.equal(+correct,(f.values[2]-f.values[1])/f.values[0]);
        if(kind==='atom') assert.equal(+correct,f.values[0]+f.values[1]);
        if(kind==='solution') {
          const [m,p,n,r]=f.values;
          assert.equal(+correct,(m*p+n*r)/(m+n));
        }
      }
    }
  }
  assert.equal(figureSchema.safeParse({kind:'sector',values:[2,370],labels:[]}).success,false);
  assert.equal(figureSchema.safeParse({kind:'dialogue',values:[],labels:['<img>', '?', 'A']}).success,false);
  assert.equal(figureSchema.safeParse({kind:'longitude',values:[13,10,2],labels:[]}).success,false);
});

test('Atölye yedek şıkkı kullanır ve yalnızca başarısız soruları yeniden ister', async () => {
  const {generateText,optionKey} = await import('../dist/text-questions.js');
  const opts={subject:'Matematik',basic:false,difficulty:'ORTA',count:2,instructions:'Oranlar',previous:[]};
  const q={question:'Üç sayısının beşe oranı kaçtır?', correct:'Cevap: 3/5',
    distractors:['A) 6/10','2/5','4/5','1/5','1/2'], explanation:'Üçü beşe böleriz.'};
  const bad={...q,question:'Üç sayısının sekize oranı kaçtır?',correct:'A',distractors:['B','C','D','E','E']};
  const next={...bad,correct:'3/8',distractors:['1/8','2/8','3/8','5/8','4/8'],explanation:'Üçü sekize böleriz.'};
  const sizes=[];
  const mock={generate:async (_config,req)=>{
    sizes.push(req.response_format.json_schema.schema.properties.items.minItems);
    return JSON.stringify({items:sizes.length===1?[q,bad]:[next]});
  }};
  const results=await generateText(mock,{keyId:'mock'},new AbortController().signal,'u',opts);
  assert.deepEqual(sizes,[2,1]);
  assert.deepEqual(results.map(item=>item.choices['ABCDE'.indexOf(item.answer)]),['3/5','3/8']);
  assert.ok(results.every(item=>new Set(item.choices.map(optionKey)).size===5));
  const repeated={generate:async()=>JSON.stringify({items:[q]})};
  await assert.rejects(generateText(repeated,{},new AbortController().signal,'u',{...opts,count:1,previous:[q.question]}),/tekrarladı/);
  await assert.rejects(generateText({generate:async()=>'{bad'}, {},new AbortController().signal,'u',opts),/eksik/);
});

test('Aynı parametrelerle 30 farklı denklem, beş seçenek ve doğrulanmış cevap oluşturulur', async () => {
  const {generateText} = await import('../dist/text-questions.js');
  const {checkLinear} = await import('../dist/check-linear.js');
  const mock={generate:async()=>JSON.stringify({items:[{factor:2,offset:3,root:4}]})};
  for(const difficulty of ['KOLAY','ORTA','ZOR']){
    const previous=[];
    for(let i=0;i<30;i++){
      const [q]=await generateText(mock,{},new AbortController().signal,'u',{basic:true,count:1,difficulty,previous,subject:'Matematik',instructions:''});
      assert.equal(new Set(q.choices).size,5);
      assert.ok(checkLinear(q)?.valid);
      previous.push(q.question);
    }
    assert.equal(new Set(previous).size,30);
  }
});

test('Metne dayalı soru, okuma parçası olmadan kabul edilmez',async()=>{
  const {generateText}=await import('../dist/text-questions.js');
  const opts={subject:'Türkçe',topic:'Paragraf',basic:false,count:1,previous:[],instructions:''};
  const passage='İnsanlar eskiden gökyüzüne bakarak yol bulurdu. Yıldızların yerini bilmek önemliydi.';
  const q={question:'Parçaya göre insanlar neye bakarak yön buluyordu?',correct:'Gökyüzüne',distractors:['Ağaçlara','Taşlara','Tabelalara','Rüzgâra','İzlere'],explanation:'Yıldızlar gökyüzündedir.'};
  let calls=0;
  const mock={generate:async()=>JSON.stringify({items:[++calls===1?q:{...q,passage}]})};
  const [item]=await generateText(mock,{},new AbortController().signal,'u',opts);
  assert.equal(calls,2);
  assert.equal(item.question,passage+'\n\n'+q.question);
});


test('Ardışık fiyat değişimlerinde indirim artırılmış fiyat üzerinden hesaplanır',async()=>{
 const {generateText}=await import('../dist/text-questions.js');
 const opts={subject:'Matematik',topic:'Yüzde problemleri',notes:'Zam ardından indirim, son fiyatı bul.',count:1,basic:false,previous:[],instructions:''};
 const ai={generate:async()=>JSON.stringify({items:[{factor:4,offset:5,root:2}]})};
 const [q]=await generateText(ai,{},new AbortController().signal,'u',opts);
 assert.equal(q.choices['ABCDE'.indexOf(q.answer)],'720');
 assert.match(q.explanation,/960 × 75/);
 assert.equal(new Set(q.choices).size,5);
});

test('Sabit ivme ve derişim sorularında sonuçlar verilerle uyuşur',async()=>{
 const {generateText}=await import('../dist/text-questions.js');
 const ai={generate:async()=>JSON.stringify({items:[{factor:1,offset:3,root:3}]})};
 for(const [subject,topic,result] of [['Fizik','Sabit ivmeli hareket ve alınan yol','28'],['Kimya','Çözelti karışımı ve derişim','4']]){
 const [q]=await generateText(ai,{},new AbortController().signal,'u',{subject,topic,count:1,basic:false,previous:[],instructions:''});
 assert.equal(q.choices['ABCDE'.indexOf(q.answer)],result);
 assert.equal(new Set(q.choices).size,5);
 }
});

test('Kaynağın birebir desteklemediği bir cevap kabul edilmez, düzenleme atfı geçersiz kılar',async()=>{
 const {fromQuote,remember,citation,snippets,needsSource}=await import('../dist/verified-questions.js');
 const text='Sivas Kongresi Eylül ayında gerçekleştirilmiş bir kongredir.';
 const page={title:'Örnek kaynak',url:'https://islamansiklopedisi.org.tr/sivas-kongresi',checked:new Date().toISOString(),text};
 const wrong=['Ocak','Mart','Nisan','Haziran'];
 const [row]=snippets([page],'Sivas Kongresi');
 assert.ok(row);
 assert.equal(snippets([page],'Bilgisayar').length,0);
 assert.equal(fromQuote(row,'Ekim',wrong,5),undefined);
 assert.equal(fromQuote(row,'Eyl',wrong,5),undefined);
 assert.equal(fromQuote(row,'Eylül',['Eylül','Ocak','Mart','Şubat'],5),undefined);
 assert.equal(needsSource('Tarih','Osmanlı','timeline'),true);
 const q=await remember(fromQuote(row,'Eylül',wrong,5));
 assert.equal(q.choices['ABCDE'.indexOf(q.answer)],'Eylül');
 assert.ok((await citation(q)).includes(page.url));
 assert.equal(await citation({...q,question:q.question+'?'}),'');
 assert.equal(await citation({...q,answer:q.answer==='B'?'A':'B'}),'');
});

test('Kaynaklar yalnız sabit alanlardan getirilir ve geçerli önbellek yeniden kullanılır',async t=>{
 const {sources}=await import('../dist/knowledge-sources.js');
 const requests=[];
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  assert.equal(opts.redirect,'error');
  assert.match(url,/^https:\/\/ogmmateryal\.eba\.gov\.tr\//);
  requests.push(url);
  return new Response('var textForPages = '+JSON.stringify(Array(9).fill('Deneme metni'))+';');
 });
 const first=await sources('Kimya','https://example.invalid');
 assert.equal(first.length,36);
 assert.equal((await sources('Kimya','Atom')).length,36);
 assert.equal(requests.length,4);
});

test('Dik üçgen konusuna altı çizim ve her şekle uygun çözüm üretilir', async()=>{
 const {scenes,triangleTask,chooseFigure,drawFigure}=await import('@bisoru/core');
 const {generateFigures,figureSchema}=await import('../dist/visual-questions.js');
 for(const mode of ['auto','table','visual']){
   for(const t of ['TYT Matematik: Dik Üçgen Problemleri','DİK ÜÇGEN','dik ucgen','pisagor'])assert.equal(chooseFigure(mode,t,'Matematik'),'triangle');
 }
 assert.equal(chooseFigure('text','Dik üçgen'),undefined);
 for(const scene of scenes)for(const count of [4,5])for(let i=1;i<=5;i++)for(let j=1;j<=6;j++){
  const q=triangleTask(scene,i,j,count-1,count);
  const f=figureSchema.parse(q.figure);
  const expected=scene==='ladder'?f.b:scene==='sail'?f.a*f.b/2:Math.round(Math.hypot(f.a,f.b))*(scene==='roof'?2:1);
  assert.equal(Number(q.choices[count-1]),expected);
  assert.equal(new Set(q.choices).size,count);
  assert.doesNotMatch(JSON.stringify(drawFigure(f)),/NaN|Infinity/);
 }
 const ai={generate:async()=>JSON.stringify({items:Array(3).fill({target:'Hipotenüs',n:1,k:1})})};
 const previous=[];
 for(let i=0;i<2;i++){
 const items=await generateFigures(ai,{},new AbortController().signal,'test','quiz',{kind:'triangle',topic:'Dik üçgen',prompt:'Dik üçgen',count:3,choices:5,previous});
 previous.push(...items.map(q=>q.figure));
 }
 assert.deepEqual(previous.map(f=>f.scene??'classic'),scenes);
 const [badTable]=await generateFigures({generate:async()=>JSON.stringify({items:[{title:'TYT Matematik: Dik Üçgen Problemleri'}]})},{},new AbortController().signal,'test','quiz',{kind:'table',topic:'Problemler',prompt:'Problemler',count:1,choices:5});
 assert.equal(badTable.figure.kind,'triangle');
});
