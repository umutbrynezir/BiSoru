import { randomInt } from 'node:crypto';
import type { PracticeItem } from '@bisoru/core';

// Her satırda ilk biçim doğru. Doğru/yanlış sorularına yalnızca denetlenen çiftleri koy.
const pairs = [
  ['birkaç', 'bir kaç'], ['her şey', 'herşey'], ['hiçbir', 'hiç bir'], ['birçok', 'bir çok'],
  ['şoför', 'şöför'], ['kılavuz', 'klavuz'], ['herkes', 'herkez'], ['yalnız', 'yanlız'],
  ['orijinal', 'orjinal'], ['sürpriz', 'süpriz'], ['laboratuvar', 'laboratuar'], ['yanlış', 'yalnış'],
  ['birdenbire', 'birden bire'], ['pek çok', 'pekçok'], ['art arda', 'artarda'], ['yan yana', 'yanyana'],
  ['egzoz', 'egsoz'], ['tıraş', 'traş'], ['eşofman', 'eşortman'], ['sarımsak', 'sarmısak'],
];

function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function spellingPractice(count: number): PracticeItem[] {
  const pool = shuffle([...pairs]);
  return Array.from({ length: count }, (_, i) => {
    const rows = pool.splice(0, 4);
    const index = randomInt(rows.length);
    const findError = i % 2 === 1;
    const choices = rows.map((pair, j) => pair[(j === index) === findError ? 1 : 0]);
    const corrections = rows.filter((row, j) => row[1] === choices[j]).map(([right, wrong]) => '“' + wrong + '” yerine “' + right + '” yazılır.');
    return {
      question: findError ? 'Hangi seçenekte yazım yanlışı vardır?' : 'Hangi seçeneğin yazımı doğrudur?',
      choices, answer: 'ABCD'[index], explanation: corrections.join(' '),
    };
  });
}
