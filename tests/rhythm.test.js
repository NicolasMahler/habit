import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rhythmDays, lastDone, progress, isReady, upNext, linkedChores, timeText } from '../src/core/rhythm.js';

const NOW = new Date(2026, 11, 2, 12); // Wed 2 Dec 2026, noon
const ago = (days, hour = 9) => new Date(2026, 11, 2 - days, hour).toISOString();
const chore = (id, n, unit = 'days', extra = {}) =>
  ({ id, kind: 'chore', name: id, tagIds: [], rhythm: n ? { n, unit } : null, inUpNext: !!n, linkTagId: null, ...extra });
const log = (itemId, at, id = `${itemId}@${at}`) => ({ id, itemId, at, fromLogId: null });

test('rhythm units convert to days', () => {
  assert.equal(rhythmDays({ n: 3, unit: 'days' }), 3);
  assert.equal(rhythmDays({ n: 2, unit: 'weeks' }), 14);
  assert.equal(rhythmDays({ n: 3, unit: 'months' }), 90);
  assert.equal(rhythmDays(null), null);
});

test('lastDone is the latest log for that item only', () => {
  const logs = [log('a', ago(5)), log('a', ago(2)), log('b', ago(0))];
  assert.equal(lastDone('a', logs), ago(2));
  assert.equal(lastDone('c', logs), null);
});

test('progress is days since last done over the rhythm', () => {
  const m = chore('monstera', 7);
  assert.equal(progress(m, [log('monstera', ago(7))], NOW), 1);
  assert.equal(progress(m, [log('monstera', ago(5))], NOW), 5 / 7);
  assert.equal(isReady(progress(m, [log('monstera', ago(7))], NOW)), true);
  assert.equal(isReady(progress(m, [log('monstera', ago(5))], NOW)), false);
});

test('a chore never done is ready', () => {
  const p = progress(chore('new', 7), [], NOW);
  assert.equal(p, Infinity);
  assert.equal(isReady(p), true);
});

test('a chore without a rhythm has no progress', () => {
  assert.equal(progress(chore('oven', null), [], NOW), null);
  assert.equal(isReady(null), false);
});

test('a log dated in the future gives progress 0, never negative', () => {
  const future = new Date(2026, 11, 9).toISOString();
  assert.equal(progress(chore('m', 7), [log('m', future)], NOW), 0);
});

test('Up next orders chores by how far through their own rhythm they are (spec §6 example)', () => {
  const items = [chore('oven', 3, 'months'), chore('hoover', 7), chore('kitchen', 3), chore('monstera', 7)];
  const logs = [log('kitchen', ago(4)), log('monstera', ago(7)), log('hoover', ago(5)), log('oven', ago(42))];
  assert.deepEqual(upNext(items, logs, NOW, null).map(e => e.item.id), ['kitchen', 'monstera', 'hoover', 'oven']);
});

test('Up next leaves out habits, chores without a rhythm and chores switched off', () => {
  const items = [
    chore('shown', 7),
    chore('off', 7, 'days', { inUpNext: false }),
    chore('no-rhythm', null, 'days', { inUpNext: true }),
    { id: 'habit', kind: 'habit', name: 'habit', tagIds: [], rhythm: null, inUpNext: false, linkTagId: null },
  ];
  assert.deepEqual(upNext(items, [], NOW, null).map(e => e.item.id), ['shown']);
});

test('Up next can be filtered to one tag', () => {
  const items = [chore('a', 7, 'days', { tagIds: ['plants'] }), chore('b', 7)];
  assert.deepEqual(upNext(items, [], NOW, 'plants').map(e => e.item.id), ['a']);
});

test('Up next ignores logs for items that no longer exist and tags that no longer exist', () => {
  const items = [chore('a', 7, 'days', { tagIds: ['gone'] })];
  const logs = [log('deleted-item', ago(1)), log('a', ago(3))];
  const list = upNext(items, logs, NOW, null);
  assert.deepEqual(list.map(e => [e.item.id, e.last]), [['a', ago(3)]]);
});

test('ties in Up next are broken by name', () => {
  const items = [chore('b', 7), chore('a', 7)];
  assert.deepEqual(upNext(items, [], NOW, null).map(e => e.item.id), ['a', 'b']);
});

test("a linked habit's list holds every chore with its tag: rhythm ones by progress, then the rest, least recent first", () => {
  const habit = { id: 'h', kind: 'habit', name: 'Tidy a room', tagIds: [], rhythm: null, inUpNext: false, linkTagId: 'tidy' };
  const items = [
    habit,
    chore('kitchen', 2, 'days', { tagIds: ['tidy'] }),
    chore('hall', null, 'days', { tagIds: ['tidy'] }),
    chore('garage', null, 'days', { tagIds: ['tidy'] }),
    chore('bath', 2, 'days', { tagIds: ['tidy'], inUpNext: false }),
    chore('other', 2),
  ];
  const logs = [log('kitchen', ago(1)), log('bath', ago(3)), log('hall', ago(1)), log('garage', ago(6))];
  assert.deepEqual(linkedChores(habit, items, logs, NOW).map(e => e.item.id), ['bath', 'kitchen', 'garage', 'hall']);
});

test('a linked list puts never-done no-rhythm chores first among them', () => {
  const habit = { id: 'h', kind: 'habit', name: 'h', tagIds: [], rhythm: null, inUpNext: false, linkTagId: 't' };
  const items = [habit, chore('done', null, 'days', { tagIds: ['t'] }), chore('never', null, 'days', { tagIds: ['t'] })];
  assert.deepEqual(linkedChores(habit, items, [log('done', ago(9))], NOW).map(e => e.item.id), ['never', 'done']);
});

test('an unlinked habit has no linked chores', () => {
  const habit = { id: 'h', kind: 'habit', name: 'h', tagIds: [], rhythm: null, inUpNext: false, linkTagId: null };
  assert.deepEqual(linkedChores(habit, [habit, chore('a', 2)], [], NOW), []);
});

test('time text never says overdue: it reads "N of ~R" while filling and just the time once ready', () => {
  const entry = (item, logs) => ({ item, progress: progress(item, logs, NOW), last: lastDone(item.id, logs) });
  const hoover = chore('hoover', 7);
  assert.equal(timeText(entry(hoover, [log('hoover', ago(5))]), NOW), '5 of ~7 days');
  assert.equal(timeText(entry(hoover, [log('hoover', ago(7))]), NOW), '7 days');
  assert.equal(timeText(entry(hoover, [log('hoover', ago(10))]), NOW), '10 days');
  assert.equal(timeText(entry(hoover, []), NOW), 'Not done yet');
  const oven = chore('oven', 3, 'months');
  assert.equal(timeText(entry(oven, [log('oven', ago(42))]), NOW), '6 of ~13 weeks');
  const yearly = chore('gutters', 6, 'months');
  assert.equal(timeText(entry(yearly, [log('gutters', ago(75))]), NOW), '2 of ~6 months');
  assert.equal(timeText(entry(chore('k', 3), [log('k', ago(1))]), NOW), '1 of ~3 days');
});

test('time text for chores without a rhythm says when they were last done', () => {
  const entry = (logs) => ({ item: chore('hall', null), progress: null, last: lastDone('hall', logs) });
  assert.equal(timeText(entry([log('hall', ago(0))]), NOW), 'last done today');
  assert.equal(timeText(entry([log('hall', ago(1))]), NOW), 'last done yesterday');
  assert.equal(timeText(entry([log('hall', ago(4))]), NOW), 'last done 4 days ago');
  assert.equal(timeText(entry([]), NOW), 'Not done yet');
});

test('time text says "done today" rather than "0 of ~N" right after a tick', () => {
  const k = chore('k', 3);
  const logs = [log('k', ago(0))];
  assert.equal(timeText({ item: k, progress: progress(k, logs, NOW), last: lastDone('k', logs) }, NOW), 'done today');
});

test('the rhythm box takes whole numbers only; empty means no rhythm', async () => {
  const { parseRhythmN } = await import('../src/core/rhythm.js');
  assert.deepEqual(parseRhythmN(''), { n: null });
  assert.deepEqual(parseRhythmN('  '), { n: null });
  assert.deepEqual(parseRhythmN('3'), { n: 3 });
  assert.deepEqual(parseRhythmN(' 12 '), { n: 12 });
  for (const bad of ['0.5', '0', '-2', '2.0.1', 'abc', '1e2']) assert.equal(parseRhythmN(bad).n, undefined, bad);
  assert.equal(parseRhythmN('0.5').error, 'Use whole numbers, e.g. 3 days or 1 week');
});
