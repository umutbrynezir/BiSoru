import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor, badgeCatalog, badgesFor, studyMilestones, checkEquation, computeNet, scoreAttempt, parseAnswerKey, nextReview, streak, dayKey, shiftDay, hitShape, extractMentions, canAssignRole, formatDuration } from '../dist/index.js';

test('net: dört yanlış bir doğruyu götürür', () => {
  assert.equal(computeNet(30, 4), 29);
  assert.equal(computeNet(10, 3), 9.25);
  assert.equal(computeNet(10, 3, 4), 9);
  assert.equal(computeNet(0, 2), -0.5);
});
test('puanlama: ders, konu, boş ve anahtarsız soru', () => {
  const q = [
    { number: 1, answer: 'A', subject: 'Fizik', topic: 'Optik' },
    { number: 2, answer: 'B', subject: 'Fizik', topic: 'Optik' },
    { number: 3, answer: 'C', subject: 'Kimya', topic: null },
    { number: 4, answer: null, subject: 'Kimya', topic: null },
  ];
  const s = scoreAttempt(q, [{ number: 1, choice: 'A' }, { number: 2, choice: 'C' }, { number: 4, choice: 'A' }]);
  assert.deepEqual([s.correct, s.wrong, s.blank, s.net], [1, 1, 1, 0.75]);
  assert.equal(s.outcomes[4], 'unkeyed');
  assert.equal(s.subjects.find((x) => x.name === 'Kimya').blank, 1);
  assert.equal(s.topics.length, 1);
});
test('cevap anahtarı biçimleri', () => {
  assert.deepEqual([...parseAnswerKey('abc x e')], [[1, 'A'], [2, 'B'], [3, 'C'], [4, null], [5, 'E']]);
  assert.deepEqual([...parseAnswerKey('1-A\n2) b 3.X')], [[1, 'A'], [2, 'B'], [3, null]]);
  assert.deepEqual([...parseAnswerKey('1A2B10C')], [[1, 'A'], [2, 'B'], [10, 'C']]);
});
test('aralıklı tekrar', () => {
  const now = new Date('2027-01-01T00:00:00Z');
  assert.equal(nextReview(0, true, now).dueAt.toISOString().slice(0, 10), '2027-01-04');
  assert.deepEqual([nextReview(3, false, now).box, nextReview(4, true, now).learned], [0, true]);
});
test('seri ve Türkiye günü', () => {
  assert.equal(dayKey(new Date('2026-12-31T21:30:00Z')), '2027-01-01');
  assert.equal(shiftDay('2027-01-01', -1), '2026-12-31');
  assert.equal(streak(['2027-01-01', '2026-12-31', '2026-12-29'], '2027-01-01'), 2);
  assert.equal(streak(['2026-12-31'], '2027-01-01'), 1);
  assert.equal(streak(['2026-12-30'], '2027-01-01'), 0);
});
test('silgi isabeti', () => {
  const rect = { id: 'r', t: 'rect', c: '#000', w: 2, x1: 0, y1: 0, x2: 100, y2: 100 };
  assert.equal(hitShape(rect, 50, 50, 4), false);
  assert.equal(hitShape(rect, 50, 2, 4), true);
  assert.equal(hitShape({ id: 'p', t: 'pen', c: '#000', w: 2, p: [0, 0, 100, 0] }, 50, 4, 4), true);
});
test('etiketleme ve rol yetkisi', () => {
  assert.deepEqual(extractMentions('selam @ayse_1, a@bc.com ve @ayse_1'), ['ayse_1']);
  assert.equal(canAssignRole('ADMIN', 'STUDENT', 'MODERATOR'), true);
  assert.equal(canAssignRole('ADMIN', 'STUDENT', 'ADMIN'), false);
  assert.equal(canAssignRole('MODERATOR', 'STUDENT', 'TEACHER'), false);
  assert.equal(formatDuration(3661), '1:01:01');
});


test('AI mini testinde basit denklem doğrulaması', () => {
  const item = { question: '3x + 7 = 22 ise x kaçtır?', choices: ['4','5','6','7'], answer: 'C', explanation: '...' };
  assert.equal(checkEquation(item).answer, 'B');
  assert.equal(checkEquation({ ...item, question: '5(x - 2) + 3 = 28 eşitliğinde x kaçtır?' }).answer, 'D');
  assert.equal(checkEquation({ ...item, question: '-x + 3 = 10 ise x nedir?' }).choices[2], '-7');
  assert.equal(checkEquation({ ...item, question: '3x + 7 = 22 ise 2x kaçtır?' }).answer, 'C');
  assert.equal(checkEquation({ ...item, question: '3x + 7 = 22 ise x kaçtır? 2x nedir?' }).answer, 'C');
});

test('rozetler eşiklerde açılır, her grubun sekiz özgün hedefi var',()=>{
 const initial={answered:0,finished:0,streak:0,learned:0,accepted:0};
 const badges=badgesFor(initial);
 assert.equal(badges.length,56);
 assert.equal(new Set(badges.map(b=>b.id)).size,56);
 assert.deepEqual(Object.values(Object.groupBy(badges,b=>b.group)).map(a=>a.length),Array(7).fill(8));
 for(const b of badges){
   assert.equal(b.earned,false);
   const progress=n=>badgesFor({...initial,[b.metric]:n}).find(x=>x.id===b.id);
   assert.equal(progress(b.goal-1).earned,false);
   assert.equal(progress(b.goal).earned,true);
   assert.equal(progress(b.goal+1).current,b.goal);
 }
 const classic=badgesFor({answered:1000,finished:1,streak:7,learned:10,accepted:25});
 for(const id of ['ilk-test','yuz-soru','bin-soru','yedi-gun','yardimci','usta','telafi'])assert.ok(classic.find(b=>b.id===id)?.earned);
});
test('çalışma serisi rekoru takvim değişse de korunur',()=>{
 const days=Array.from({length:7},(_,i)=>({date:shiftDay('2026-12-29',i),answered:i,seconds:60}));
 days.push({date:'2027-01-05',answered:0,seconds:59},{date:'2027-01-06',answered:30,seconds:0});
 assert.deepEqual(studyMilestones(days.reverse()),{answered:51,minutes:7,bestDay:30,days:8,streak:7});
});
test('XP hedefleri, seviye geçişleri ve kalıcı rozet',()=>{
 assert.ok(badgeCatalog.every(b=>Number.isInteger(b.xp)&&b.xp>0));
 assert.deepEqual(levelFor(99),{level:1,xp:99,progress:99,needed:100,remaining:1});
 assert.deepEqual(levelFor(100),{level:2,xp:100,progress:0,needed:150,remaining:150});
 assert.equal(levelFor(249).level,2);
 assert.equal(levelFor(250).level,3);
 const b=badgesFor({},true,new Map([['ilk-kayit',50]])).find(b=>b.id==='ilk-kayit');
 assert.equal(b.earned,true);
 assert.equal(b.current,1);
});

test('Türkiye takviminde hafta, ay ve yıl geçişi',async()=>{
 const {periodDates}=await import('../dist/index.js');
 assert.deepEqual(periodDates('2027-01-01'),{today:'2027-01-01',week:'2026-12-28',weekEnd:'2027-01-03',month:'2027-01-01',monthEnd:'2027-01-31'});
 assert.equal(periodDates('2027-01-04').week,'2027-01-04');
 assert.equal(periodDates('2028-02-01').monthEnd,'2028-02-29');
 assert.equal(dayKey(new Date('2027-01-03T21:00:00Z')),'2027-01-04');
});

test('Lig bölgeleri ve sınırları',async()=>{
 const {leagueOutcome,leagueZones}=await import('../dist/index.js');
 assert.deepEqual(leagueZones(10),{lastUp:2,firstDown:9});
 assert.equal(leagueOutcome(0,1,1),1);
 assert.equal(leagueOutcome(0,10,10),0);
 assert.equal(leagueOutcome(3,2,10),3);
 assert.equal(leagueOutcome(2,2,10),3);
 assert.equal(leagueOutcome(2,8,10),2);
 assert.equal(leagueOutcome(2,9,10),1);
 assert.equal(leagueOutcome(1,null,5),1);
});
