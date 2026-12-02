import { test } from 'node:test';
import assert from 'node:assert/strict';
import { navOpen, navBack, tapGuard } from '../src/core/nav.js';

test('a chore opened from a habit page goes back to that habit, then to the tab', () => {
  const habit = navOpen(null, 'habit', 'h1', 'Habits');
  const chore = navOpen(habit, 'chore', 'c1', 'Habits');
  assert.deepEqual([chore.type, chore.id, chore.from], ['chore', 'c1', 'Habits']);
  assert.deepEqual(navBack(chore), habit);
  assert.equal(navBack(habit), null);
});

test('a page opened from a tab remembers that tab', () => {
  const p = navOpen(null, 'chore', 'c1', 'Up next');
  assert.equal(p.from, 'Up next');
  assert.equal(navBack(p), null);
});

test('ticks within 400ms of the last accepted one are ignored, then accepted again', () => {
  let t = 1000;
  const ok = tapGuard(400, () => t);
  assert.equal(ok(), true);
  t = 1300; assert.equal(ok(), false);
  t = 1401; assert.equal(ok(), true);
});
