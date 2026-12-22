import { test } from 'node:test';
import assert from 'node:assert/strict';
import { upNextHabits, chipTagIds, habitIcon, firstEmoji, doneToday } from '../src/core/habits.js';

const chore = (id, tagIds, extra = {}) => ({ id, kind: 'chore', name: id, tagIds, rhythm: { n: 3, unit: 'days' }, inUpNext: true, ...extra });
const habit = (id, name, tagIds = [], extra = {}) => ({ id, kind: 'habit', name, tagIds, ...extra });

test('upNextHabits: every habit, alphabetical, chores ignored', () => {
  const items = [habit('s', 'Stretch'), chore('c', []), habit('r', 'Read'), habit('d', 'Daily tidy')];
  assert.deepEqual(upNextHabits(items, null).map(h => h.id), ['d', 'r', 's']);
});

test('upNextHabits: a tag filter keeps only habits with that tag', () => {
  const items = [habit('s', 'Stretch', ['t1']), habit('r', 'Read', ['t2'])];
  assert.deepEqual(upNextHabits(items, 't1').map(h => h.id), ['s']);
  assert.deepEqual(upNextHabits(items, 'none'), []);
});

test('chipTagIds: tags on Up next chores or on any habit', () => {
  const items = [
    chore('a', ['onUpNext']),
    chore('b', ['noRhythm'], { rhythm: null }),
    chore('c', ['switchedOff'], { inUpNext: false }),
    habit('h', 'Read', ['habitOnly']),
  ];
  assert.deepEqual([...chipTagIds(items)].sort(), ['habitOnly', 'onUpNext']);
});

test('habitIcon: chosen emoji, else first letter uppercased', () => {
  assert.equal(habitIcon({ name: ' read' }), 'R');
  assert.equal(habitIcon({ name: 'read', icon: '📖' }), '📖');
  assert.equal(habitIcon({ name: 'read', icon: null }), 'R');
  assert.equal(habitIcon({ name: '📖 Read' }), '📖');
  assert.equal(habitIcon({ name: '   ' }), '·');
});

test('firstEmoji keeps the whole first emoji and ignores text', () => {
  assert.equal(firstEmoji('📖'), '📖');
  assert.equal(firstEmoji('hi📖x'), '📖');
  assert.equal(firstEmoji('👍🏽'), '👍🏽');
  assert.equal(firstEmoji('✍️'), '✍️');
  assert.equal(firstEmoji('👨‍👩‍👧'), '👨‍👩‍👧');
  assert.equal(firstEmoji('🇬🇧'), '🇬🇧');
  assert.equal(firstEmoji('abc'), null);
  assert.equal(firstEmoji(''), null);
  assert.equal(firstEmoji(undefined), null);
});

test('a linked habit shows under the tag it counts, and that tag gets a chip', () => {
  const items = [habit('t', 'Tidy a room', [], { linkTagId: 'daily' }), habit('r', 'Read', [])];
  assert.deepEqual(upNextHabits(items, 'daily').map(h => h.id), ['t']);
  assert.deepEqual([...chipTagIds(items)], ['daily']);
});

test('firstEmoji: keycaps count; plain text symbols do not', () => {
  assert.equal(firstEmoji('1️⃣'), '1️⃣');
  assert.equal(firstEmoji('#️⃣'), '#️⃣');
  assert.equal(firstEmoji('© 2026'), null);
  assert.equal(firstEmoji('↔'), null);
  assert.equal(firstEmoji('❤️'), '❤️');
});

test('habitIcon keeps a letter that would uppercase into two', () => {
  assert.equal(habitIcon({ name: 'ßa' }), 'ß');
  assert.equal(habitIcon({ name: 'ﬁt' }), 'ﬁ');
});

test('doneToday: a log on the same local day counts, own or fed from a chore', () => {
  const now = new Date(2026, 11, 22, 9, 0);
  const at = (d, h) => new Date(2026, 11, d, h).toISOString();
  assert.equal(doneToday('h', [{ itemId: 'h', at: at(22, 0) }], now), true);
  assert.equal(doneToday('h', [{ itemId: 'h', at: at(22, 23), fromLogId: 'c1' }], now), true);
  assert.equal(doneToday('h', [{ itemId: 'h', at: at(21, 23) }], now), false);
  assert.equal(doneToday('h', [{ itemId: 'other', at: at(22, 8) }], now), false);
  assert.equal(doneToday('h', [], now), false);
});
