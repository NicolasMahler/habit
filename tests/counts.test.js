import { test } from 'node:test';
import assert from 'node:assert/strict';
import { counts, longestRun, history } from '../src/core/counts.js';

const NOW = new Date(2026, 11, 2, 12); // Wed 2 Dec 2026
const on = (m, d, h = 9) => new Date(2026, m, d, h).toISOString();
const log = (itemId, at, id = Math.random().toString(36)) => ({ id, itemId, at, fromLogId: null });

test('counts are times, by Monday weeks and calendar months', () => {
  const logs = [
    log('h', on(10, 30)),     // Mon 30 Nov: this week, last month
    log('h', on(11, 1, 8)),   // Tue 1 Dec
    log('h', on(11, 1, 20)),  // Tue 1 Dec again: counts twice
    log('h', on(10, 29)),     // Sun 29 Nov: last week
    log('h', on(10, 15)),
  ];
  assert.deepEqual(counts('h', logs, NOW), { week: 3, month: 2, all: 5 });
});

test("other items' logs, including ones for deleted items, don't count", () => {
  const logs = [log('h', on(11, 1)), log('gone', on(11, 1)), log('x', on(11, 2))];
  assert.deepEqual(counts('h', logs, NOW), { week: 1, month: 1, all: 1 });
});

test('longest run is the most consecutive days with at least one log', () => {
  const logs = [log('h', on(11, 1)), log('h', on(11, 2)), log('h', on(11, 2, 18)), log('h', on(11, 3)), log('h', on(11, 5))];
  assert.equal(longestRun('h', logs), 3);
});

test('longest run is 0 with no logs and 1 with one', () => {
  assert.equal(longestRun('h', []), 0);
  assert.equal(longestRun('h', [log('h', on(11, 1))]), 1);
});

test('longest run spans a month end', () => {
  const logs = [log('h', on(10, 29)), log('h', on(10, 30)), log('h', on(11, 1))];
  assert.equal(longestRun('h', logs), 3);
});

test('history is newest first and only this item', () => {
  const a = log('h', on(11, 1), 'a'), b = log('h', on(11, 2), 'b'), c = log('x', on(11, 3), 'c');
  assert.deepEqual(history('h', [a, c, b]).map(l => l.id), ['b', 'a']);
});
