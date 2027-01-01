import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  studioSubjects,
  themeFor,
  alternatives,
  quantitativeTheme,
  illustration,
  illustratedTask,
  paint,
  chooseFigure,
  scenes,
  triangleTask,
  drawFigure,
} from '../dist/index.js';
test('Her hazır konu için altı ayrı çizim ve geçerli seçenekler', () => {
  let total = 0;
  for (const [subject, topics] of Object.entries(studioSubjects))
    for (const topic of topics) {
      const triangle = chooseFigure('auto', topic, subject) === 'triangle';
      const theme = themeFor(subject, topic);
      if (!triangle) assert.notEqual(theme, 'custom', topic);
      const names = triangle ? scenes : alternatives(theme);
      assert.equal(new Set(names).size, 6);
      const shapes = new Set();
      for (let variant = 0; variant < 6; variant++) {
        total++;
        for (const seed of [0, 1, 102, 209]) {
          const f = triangle
            ? triangleTask(names[variant], 2, 3, 1).figure
            : illustration(theme, variant, seed, topic, 'Bir örnek metin.');
          const parts = drawFigure(f);
          assert.doesNotMatch(JSON.stringify(parts), /NaN|Infinity|undefined|null/);
          if (seed === 0) shapes.add(JSON.stringify(parts));
          if (!triangle && quantitativeTheme(theme)) {
            const q = illustratedTask(f, seed % 5);
            assert.equal(new Set(q.choices).size, 5);
            const p = paint(f);
            assert.equal(q.choices['ABCDE'.indexOf(q.answer)], String(p.answer) + p.unit);
            assert.ok(q.explanation.length >= 3 && q.question.length >= 6, topic);
          }
        }
      }
      assert.equal(shapes.size, 6, topic);
    }
  assert.equal(total, 252);
});
