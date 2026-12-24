import test from 'node:test';
import assert from 'node:assert/strict';
import { weightedMovingAverage } from '../src/utils/prediction.js';
import { generateRecommendations } from '../src/utils/recommendations.js';
import { buildSampleRows } from '../src/demoClient.js';

test('weighted moving average favours recent months', () => {
  assert.equal(weightedMovingAverage([5000, 6000, 7000]), 6333);
  assert.equal(weightedMovingAverage([5000]), null);
});

test('flags a category more than 20% above its average', () => {
  const rows = [
    { category: 'Food', amount: 1000, date: '2026-07-01' },
    { category: 'Food', amount: 1000, date: '2026-08-01' },
    { category: 'Food', amount: 1300, date: '2026-09-01' },
    { category: 'Bills', amount: 500, date: '2026-08-01' },
    { category: 'Bills', amount: 550, date: '2026-09-01' },
  ];
  assert.deepEqual(generateRecommendations(rows, '2026-09'), [
    { category: 'Food', currentSpend: 1300, avgSpend: 1000, percentAbove: 30 },
  ]);
});

test('demo data never contains future dates', () => {
  const rows = buildSampleRows(new Date(2026, 11, 10));
  assert.ok(rows.length > 40);
  assert.ok(rows.every((r) => r.txn_date <= '2026-12-10'));
});
