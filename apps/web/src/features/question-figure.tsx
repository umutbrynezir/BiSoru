'use client';
import { useState } from 'react';
import { CheckCircle, CaretDown, MagnifyingGlassPlus, Plus, Trash } from '@phosphor-icons/react';
import {
  bySubject,
  lessonKinds,
  exampleLesson,
  controls,
  type LessonKind,
  scenes,
  sceneNames,
  sceneHelp,
  type Scene,
  chooseFigure,
  drawFigure,
  figureAlt,
  figureHeight,
  type Theme,
  alternatives,
  themeFor,
  illustration,
  quantitativeTheme,
  figureNames,
  figureWidth,
  type Figure,
  type FigureKind,
  type FigureMode,
} from '@bisoru/core';
import { cx, Dialog } from '@/ui';

const examples: Record<FigureKind, Figure> = {
  ...(Object.fromEntries(lessonKinds.map((k) => [k, exampleLesson(k)])) as Record<LessonKind, Figure>),
  bars: {
    kind: 'bars',
    title: 'Atölyelere katılan öğrenci sayısı',
    labels: ['Müzik', 'Tiyatro', 'Resim', 'Robotik'],
    values: [24, 16, 32, 20],
  },
  line: { kind: 'line', title: 'Bir aracın hızı (m/s)', labels: ['0 sn', '2 sn', '4 sn', '6 sn'], values: [5, 15, 10, 20] },
  table: {
    kind: 'table',
    title: 'Deney koşulları',
    rows: [
      ['Düzenek', 'Sıcaklık (°C)'],
      ['I', '10'],
      ['II', '20'],
      ['III', '30'],
    ],
  },
  balance: { kind: 'balance', count: 3, extra: 5, total: 26 },
  triangle: { kind: 'triangle', a: 6, b: 8 },
  circuit: { kind: 'circuit', r1: 4, r2: 8, voltage: 24 },
};
const kinds = Object.keys(figureNames) as FigureKind[];
function Drawing({ figure: f }: { figure: Figure }) {
  return (
    <svg
      role="img"
      aria-label={figureAlt(f)}
      viewBox={'0 0 ' + figureWidth + ' ' + figureHeight}
      className="block h-auto w-full rounded-xl bg-white"
      style={{ fontFamily: 'Arial, sans-serif' }}
    >
      {drawFigure(f).map((p, i) =>
        p.op === 'text' ? (
          <text
            key={i}
            x={p.x}
            y={p.y}
            fill={p.color}
            fontWeight={p.bold ? 700 : 400}
            fontSize={p.size}
            textAnchor="middle"
            dominantBaseline="central"
          >
            {p.text}
          </text>
        ) : p.op === 'circle' ? (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={p.fill} />
        ) : (
          <path key={i} d={p.d} stroke={p.stroke} fill={p.fill ?? 'none'} strokeWidth={p.width} strokeLinejoin="round" />
        ),
      )}
    </svg>
  );
}
export function QuestionFigure({ figure }: { figure: Figure }) {
  const [open, set] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[32rem]">
      <button
        type="button"
        onClick={() => set(true)}
        aria-label={figureAlt(figure) + ' Görseli büyüt'}
        className="group relative block w-full overflow-hidden rounded-2xl border border-line bg-white p-1 hover:border-link"
      >
        <Drawing figure={figure} />
        <MagnifyingGlassPlus aria-hidden className="absolute right-2 top-2 text-slate-500 group-hover:text-blue-700" size={17} />
      </button>
      {open && (
        <Dialog
          title={figure.kind === 'illustration' ? alternatives(figure.theme)[figure.variant] : figureNames[figure.kind]}
          onClose={() => set(false)}
        >
          <Drawing figure={figure} />
          <p className="mt-3 text-sm text-muted">{figureAlt(figure)}</p>
        </Dialog>
      )}
    </div>
  );
}
export function FigureSelect({
  mode,
  set,
  subject,
  english = false,
}: {
  mode: FigureMode;
  set: (m: FigureMode) => void;
  english?: boolean;
  subject?: string;
}) {
  const recommended = bySubject[subject ?? ''] ?? [];
  const option = (k: FigureKind) => (
    <option key={k} value={k}>
      {figureNames[k]}
    </option>
  );
  const rest = kinds.filter((k) => !recommended.some((r) => r === k) && (!english || k === 'table'));
  return (
    <select
      aria-label="Soru görseli"
      className="min-h-10 max-w-full rounded-xl border border-line bg-surface pr-8 pl-3 text-sm font-semibold"
      value={mode}
      onChange={(e) => set(e.target.value as FigureMode)}
    >
      <option value="auto">Otomatik görsel</option>
      <option value="text">Yalnızca metin</option>
      <option value="visual">Her soru görselli</option>
      {recommended.length > 0 ? (
        <>
          <optgroup label={subject + ' için'}>{recommended.map(option)}</optgroup>
          <optgroup label="Diğer görseller">{rest.map(option)}</optgroup>
        </>
      ) : (
        rest.map(option)
      )}
    </select>
  );
}
export function SceneChoices({ active, select }: { active?: Scene; select: (scene: Scene) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {scenes.map((scene) => (
        <button
          type="button"
          key={scene}
          aria-pressed={active === scene}
          aria-label={sceneNames[scene]}
          title={sceneHelp[scene]}
          onClick={() => select(scene)}
          className={cx(
            'group relative grid min-w-0 gap-1.5 overflow-hidden rounded-xl border p-1.5 text-center transition-colors',
            active === scene ? 'border-link bg-tint text-link ring-1 ring-link' : 'border-line bg-surface hover:border-link',
          )}
        >
          <span className="block overflow-hidden rounded-lg bg-white">
            <Drawing figure={{ kind: 'triangle', a: 6, b: 8, scene }} />
          </span>
          <span className="pb-0.5 text-xs font-semibold">{sceneNames[scene]}</span>
          {active === scene && (
            <CheckCircle weight="fill" size={17} className="absolute right-1 top-1 rounded-full bg-white text-link" />
          )}
        </button>
      ))}
    </div>
  );
}
export function TopicChoices({
  topic,
  theme,
  active,
  select,
  copy = '',
  seed = 102,
}: {
  topic: string;
  theme: Theme;
  active: number;
  select: (n: number) => void;
  copy?: string;
  seed?: number;
}) {
  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold">
          {theme === 'custom' ? 'Genel metin düzenleri' : quantitativeTheme(theme) ? 'Konu çizimleri' : 'Metin düzenleri'} · 6 seçenek
        </span>
        <button
          type="button"
          aria-pressed={active === -1}
          className={cx(
            'rounded-full border px-3 py-1 text-xs font-semibold',
            active === -1 ? 'bg-tint text-link border-link' : 'border-line',
          )}
          onClick={() => select(-1)}
        >
          Karışık
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {alternatives(theme).map((label, i) => (
          <button
            type="button"
            key={i}
            aria-label={label}
            aria-pressed={active === i}
            className={cx(
              'min-w-0 rounded-xl border p-1.5 transition-colors hover:border-link',
              active === i ? 'border-link bg-tint text-link ring-1 ring-link' : 'border-line bg-surface',
            )}
            onClick={() => select(i)}
          >
            <Drawing figure={illustration(theme, i, seed, topic, copy)} />
            <span className="block py-1 text-xs font-semibold">{label}</span>
          </button>
        ))}
      </div>
      {active >= 0 && (
        <div className="mx-auto w-full max-w-sm">
          <Drawing figure={illustration(theme, active, seed, topic, copy)} />
        </div>
      )}
      <p className="text-xs leading-relaxed text-muted">
        {active === -1 ? 'Yeni sorularda altı düzen sırayla kullanılır. ' : 'Yeni sorular seçtiğin düzenle hazırlanır. '}
        {quantitativeTheme(theme) ? 'Değerler, şıklar ve çözüm çizime göre hesaplanır.' : 'Soru metni üretildiğinde görsele yerleşir.'}
      </p>
    </div>
  );
}
export function FigureSettings({
  layout,
  onLayout,
  scene,
  onScene,
  mode,
  set,
  topic,
  subject,
  english,
}: {
  mode: FigureMode;
  set: (m: FigureMode) => void;
  topic: string;
  subject: string;
  english: boolean;
  layout: number;
  onLayout: (n: number) => void;
  scene?: Scene;
  onScene: (scene?: Scene) => void;
}) {
  const k = chooseFigure(mode, topic, subject);
  const gallery = (mode === 'auto' || mode === 'visual') && k !== 'triangle';
  return (
    <section className="grid min-w-0 gap-3 rounded-2xl border border-line bg-sunken/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Soru görseli</h3>
        <FigureSelect mode={mode} set={set} english={english} subject={subject} />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-muted">{subject} için</span>
        {(subject === 'Geometri' || subject === 'Matematik') && (
          <button
            type="button"
            aria-pressed={k === 'triangle'}
            className={cx(
              'rounded-full border px-3 py-1.5 text-xs font-semibold',
              k === 'triangle' ? 'border-link bg-tint text-link' : 'border-line bg-surface hover:border-link',
            )}
            onClick={() => set('triangle')}
          >
            Dik üçgen · 6 çizim
          </button>
        )}
        {bySubject[subject]?.map((type) => (
          <button
            type="button"
            key={type}
            aria-pressed={mode === type}
            className={cx(
              'rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
              mode === type ? 'border-link bg-tint text-link' : 'border-line bg-surface hover:border-link hover:text-link',
            )}
            onClick={() => set(mode === type ? 'auto' : type)}
          >
            {figureNames[type]}
          </button>
        ))}
      </div>
      {k === 'triangle' && (
        <div className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">Çizim seç</span>
            <button
              type="button"
              aria-pressed={!scene}
              onClick={() => onScene(undefined)}
              className={cx('rounded-full px-3 py-1 text-xs font-semibold', !scene ? 'bg-tint text-link' : 'bg-surface text-muted')}
            >
              Karışık
            </button>
          </div>
          <SceneChoices active={scene} select={(s) => onScene(s === scene ? undefined : s)} />
          <p className="text-xs leading-relaxed text-muted">
            {scene
              ? sceneHelp[scene] + ' · Her soru bu çizimle hazırlanır.'
              : 'Her soruda çizim türü değişir. Ölçüler, şıklar ve çözüm birlikte oluşturulur.'}
          </p>
        </div>
      )}
      {gallery && <TopicChoices topic={topic} theme={themeFor(subject, topic)} active={layout} select={onLayout} />}
      {!gallery && k && k !== 'triangle' && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="w-60 max-w-full rounded-xl border border-line bg-white p-1">
            <Drawing figure={examples[k]} />
          </span>
          <div className="min-w-36 flex-1">
            <p className="text-sm font-semibold">{figureNames[k]} örneği</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Bu seçimde tüm yeni sorular görselli hazırlanır. Çizim PDF’ye de eklenir.
            </p>
          </div>
        </div>
      )}
      {!gallery && !k && (
        <p className="text-xs text-muted">
          {mode === 'text'
            ? 'Yeni sorular metin olarak hazırlanır.'
            : 'Bu konuyla otomatik eşleşen çizim yok. Görsel eklemek için bir tür seçebilirsin.'}
        </p>
      )}
    </section>
  );
}

const field = 'min-h-10 w-full min-w-0 rounded-lg border border-line bg-surface px-2 text-sm';
export function FigureEditor({ figure: f, set }: { figure?: Figure; set: (f: Figure | undefined) => void }) {
  const change = <K extends FigureKind>(kind: K) => set(examples[kind]);
  const choose = (
    <select
      aria-label="Çizim türü"
      className="min-h-10 rounded-lg border border-line bg-surface pr-8 pl-2 text-sm"
      value={f?.kind === 'illustration' ? '' : (f?.kind ?? '')}
      onChange={(e) => change(e.target.value as FigureKind)}
    >
      {(!f || f.kind === 'illustration') && (
        <option disabled value="">
          {f?.kind === 'illustration' ? alternatives(f.theme)[f.variant] : 'Görsel ekle'}
        </option>
      )}
      {kinds.map((k) => (
        <option value={k} key={k}>
          {figureNames[k]}
        </option>
      ))}
    </select>
  );
  if (!f)
    return (
      <div className="mt-3 flex items-center gap-2">
        <Plus size={16} />
        {choose}
      </div>
    );
  const number = (label: string, key: string, v: number, max: number, min = 1) => (
    <label className="grid min-w-0 gap-1 text-xs">
      {label}
      <input
        type="number"
        className={field}
        min={min}
        max={max}
        value={v}
        onChange={(e) => set({ ...f, [key]: Math.min(max, Math.max(min, Math.trunc(+e.target.value))) })}
      />
    </label>
  );
  return (
    <div className="my-4 grid gap-4 rounded-2xl border border-line bg-sunken/40 p-3 sm:p-4">
      <QuestionFigure figure={f} />
      <details>
        <summary className="flex cursor-pointer items-center justify-center gap-2 text-sm font-semibold text-link">
          Görseli düzenle <CaretDown />
        </summary>
        <div className="mt-4 grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {choose}
            {f.kind === 'illustration' && f.copy && (
              <textarea
                aria-label="Görsel metni"
                className={field}
                maxLength={214}
                value={f.copy}
                onChange={(e) => set({ ...f, copy: e.target.value })}
              />
            )}
            <button type="button" className="inline-flex items-center gap-1 text-sm text-bad-ink" onClick={() => set(undefined)}>
              <Trash />
              Görseli kaldır
            </button>
          </div>
          {'labels' in f && !('title' in f) && (
            <div className="grid grid-cols-2 gap-2">
              {controls[f.kind].map(([label, min, max], i) => (
                <label className="grid min-w-0 gap-1 text-xs" key={i}>
                  {label}
                  <input
                    type="number"
                    className={field}
                    min={min}
                    max={max}
                    value={f.values[i]}
                    onChange={(e) =>
                      set({
                        ...f,
                        values: f.values.map((v, j) => (j !== i ? v : Math.min(max, Math.max(min, Math.trunc(+e.target.value))))),
                      })
                    }
                  />
                </label>
              ))}
              {f.labels.map((s, i) => (
                <label
                  key={i}
                  className={cx('grid min-w-0 gap-1 text-xs', f.kind === 'dialogue' || f.kind === 'flow' ? 'col-span-2' : '')}
                >
                  Metin {i + 1}
                  <input
                    className={field}
                    maxLength={100}
                    value={s}
                    onChange={(e) => set({ ...f, labels: f.labels.map((v, j) => (i === j ? e.target.value : v)) })}
                  />
                </label>
              ))}
            </div>
          )}
          {'title' in f && (
            <label className="grid gap-1 text-xs">
              Başlık
              <input maxLength={46} value={f.title} className={field} onChange={(e) => set({ ...f, title: e.target.value })} />
            </label>
          )}
          {(f.kind === 'bars' || f.kind === 'line') &&
            f.labels.map((v, i) => (
              <div key={i} className="grid grid-cols-2 gap-2">
                <input
                  aria-label={i + 1 + '. etiket'}
                  maxLength={14}
                  className={field}
                  value={v}
                  onChange={(e) => set({ ...f, labels: f.labels.map((s, j) => (i === j ? e.target.value : s)) })}
                />
                <input
                  aria-label={i + 1 + '. değer'}
                  type="number"
                  min={0}
                  max={10000}
                  className={field}
                  value={f.values[i]}
                  onChange={(e) =>
                    set({
                      ...f,
                      values: f.values.map((s, j) => (i === j ? Math.min(10000, Math.max(0, Math.trunc(+e.target.value))) : s)),
                    })
                  }
                />
              </div>
            ))}
          {f.kind === 'table' &&
            f.rows.map((r, i) => (
              <div key={i} className="grid grid-cols-2 gap-2">
                {r.map((v, j) => (
                  <input
                    key={j}
                    aria-label={i + 1 + '. satır ' + (j + 1) + '. sütun'}
                    maxLength={j ? 26 : 22}
                    className={field}
                    value={v}
                    onChange={(e) => {
                      const rows = structuredClone(f.rows);
                      rows[i][j] = e.target.value;
                      set({ ...f, rows });
                    }}
                  />
                ))}
              </div>
            ))}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {f.kind === 'triangle' && (
              <>
                {number(
                  !f.scene || f.scene === 'classic'
                    ? 'AB (cm)'
                    : f.scene === 'ladder' || f.scene === 'sail'
                      ? 'Taban (m)'
                      : 'Yükseklik (m)',
                  'a',
                  f.a,
                  160,
                )}
                {number(
                  !f.scene || f.scene === 'classic'
                    ? 'BC (cm)'
                    : f.scene === 'ladder' || f.scene === 'sail'
                      ? 'Yükseklik (m)'
                      : f.scene === 'roof'
                        ? 'Yarım taban (m)'
                        : 'Yatay uzaklık (m)',
                  'b',
                  f.b,
                  160,
                )}
              </>
            )}
            {f.kind === 'balance' && (
              <>
                {number('Kutu sayısı', 'count', f.count, 4)}
                {number('Ek kütle (g)', 'extra', f.extra, 99)}
                {number('Sağ kefe (g)', 'total', f.total, 999)}
              </>
            )}
            {f.kind === 'circuit' && (
              <>
                {number('Sol direnç (Ω)', 'r1', f.r1, 99)}
                {number('Sağ direnç (Ω)', 'r2', f.r2, 99)}
                {number('Gerilim (V)', 'voltage', f.voltage, 999)}
              </>
            )}
          </div>
          <p className="text-xs text-muted">Verileri değiştirirsen soru metnini, seçenekleri ve çözümü de güncelle.</p>
        </div>
      </details>
    </div>
  );
}
