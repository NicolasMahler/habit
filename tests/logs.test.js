import { test } from 'node:test';
import assert from 'node:assert/strict';
import { logDone, undoIds, deleteLog, redateLog, deleteItem, deleteTag, canChangeKind, isFed } from '../src/core/logs.js';
import { counts } from '../src/core/counts.js';

const AT = new Date(2026, 11, 2, 9).toISOString();
const chore = (id, tagIds) => ({ id, kind: 'chore', name: id, tagIds, rhythm: { n: 2, unit: 'days' }, inUpNext: true, linkTagId: null });
const habit = (id, linkTagId) => ({ id, kind: 'habit', name: id, tagIds: [], rhythm: null, inUpNext: false, linkTagId });

const kitchen = chore('kitchen', ['daily', 'kitchen']);
const habitA = habit('A', 'daily');
const habitB = habit('B', 'kitchen');
const items = [kitchen, habitA, habitB];

test('doing a chore also logs once for every habit linked to one of its tags', () => {
  const { add } = logDone(kitchen, AT, items);
  assert.equal(add.length, 3);
  const [own, ...fed] = add;
  assert.deepEqual([own.itemId, own.at, own.fromLogId], ['kitchen', AT, null]);
  assert.deepEqual(fed.map(l => [l.itemId, l.at, l.fromLogId]).sort(), [['A', AT, own.id], ['B', AT, own.id]]);
  assert.equal(new Set(add.map(l => l.id)).size, 3);
});

test('a habit linked to a tag the chore has twice over still gets one log', () => {
  const both = habit('both', 'daily');
  const twice = chore('twice', ['daily', 'daily']);
  const { add } = logDone(twice, AT, [twice, both]);
  assert.deepEqual(add.map(l => l.itemId), ['twice', 'both']);
});

test('doing a habit directly logs only the habit', () => {
  const { add } = logDone(habitA, AT, items);
  assert.deepEqual(add.map(l => [l.itemId, l.fromLogId]), [['A', null]]);
});

test('undo removes exactly the logs that one tap created, even after another tap', () => {
  const first = logDone(kitchen, AT, items).add;
  const second = logDone(kitchen, AT, items).add;
  const ids = undoIds(first);
  assert.deepEqual(ids.sort(), first.map(l => l.id).sort());
  assert.ok(second.every(l => !ids.includes(l.id)));
});

test('deleting a chore log also removes the habit logs it fed', () => {
  const add = logDone(kitchen, AT, items).add;
  const other = { id: 'x', itemId: 'A', at: AT, fromLogId: null };
  assert.deepEqual(deleteLog(add[0].id, [...add, other]).remove.sort(), add.map(l => l.id).sort());
});

test('deleting a fed habit log on its own removes just that log', () => {
  const add = logDone(kitchen, AT, items).add;
  assert.deepEqual(deleteLog(add[1].id, add).remove, [add[1].id]);
});

test('changing a chore log date moves the habit logs it fed', () => {
  const add = logDone(kitchen, AT, items).add;
  const later = new Date(2026, 11, 1, 12).toISOString();
  const { put } = redateLog(add[0].id, later, add);
  assert.equal(put.length, 3);
  assert.ok(put.every(l => l.at === later));
  assert.deepEqual(put.map(l => l.id).sort(), add.map(l => l.id).sort());
});

test("deleting a chore removes its own logs but keeps the habits' counts", () => {
  const add = logDone(kitchen, AT, items).add;
  const { remove } = deleteItem('kitchen', add);
  assert.deepEqual(remove, [add[0].id]);
  const left = add.filter(l => !remove.includes(l.id));
  assert.equal(isFed(left[0], left), false); // its chore log is gone: now treated as a direct log
  assert.equal(counts('A', left, new Date(2026, 11, 2, 12)).all, 1);
});

test('a fed habit log is fed while its chore log exists', () => {
  const add = logDone(kitchen, AT, items).add;
  assert.equal(isFed(add[1], add), true);
  assert.equal(isFed(add[0], add), false);
});

test('deleting a tag unlinks habits and untags chores without touching logs', () => {
  const { put } = deleteTag('daily', items);
  const byId = Object.fromEntries(put.map(i => [i.id, i]));
  assert.deepEqual(byId.kitchen.tagIds, ['kitchen']);
  assert.equal(byId.A.linkTagId, null);
  assert.equal(byId.B, undefined); // untouched items aren't rewritten
  const add = logDone(kitchen, AT, items).add;
  assert.equal(counts('A', add, new Date(2026, 11, 2, 12)).all, 1);
});

test('the kind can only change before anything is logged', () => {
  assert.equal(canChangeKind('kitchen', []), true);
  assert.equal(canChangeKind('kitchen', [{ id: 'l', itemId: 'kitchen', at: AT, fromLogId: null }]), false);
  assert.equal(canChangeKind('kitchen', [{ id: 'l', itemId: 'other', at: AT, fromLogId: null }]), true);
});
