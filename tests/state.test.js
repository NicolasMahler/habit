import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyChange } from '../src/core/state.js';
import { logDone, deleteLog } from '../src/core/logs.js';

const kitchen = { id: 'k', kind: 'chore', name: 'k', tagIds: ['t'], rhythm: { n: 2, unit: 'days' }, inUpNext: true, linkTagId: null };
const habit = { id: 'h', kind: 'habit', name: 'h', tagIds: [], rhythm: null, inUpNext: false, linkTagId: 't' };
const base = { items: [kitchen, habit], logs: [], tags: [{ id: 't', name: 't' }], settings: {} };

test('applyChange puts new and replaces existing records, and removes by id', () => {
  const s1 = applyChange(base, { put: { tags: [{ id: 't', name: 'renamed' }, { id: 'u', name: 'new' }] } });
  assert.deepEqual(s1.tags.map(t => t.name), ['renamed', 'new']);
  const s2 = applyChange(s1, { remove: { tags: ['t'] } });
  assert.deepEqual(s2.tags.map(t => t.id), ['u']);
  assert.equal(base.tags[0].name, 't'); // input untouched
});

test('a delete computed straight after a tick, from the state that tick produced, removes the fed habit log too', () => {
  const { add } = logDone(kitchen, '2026-12-02T09:00:00.000Z', base.items);
  const afterTick = applyChange(base, { put: { logs: add } });
  const { remove } = deleteLog(add[0].id, afterTick.logs);
  const afterDelete = applyChange(afterTick, { remove: { logs: remove } });
  assert.deepEqual(afterDelete.logs, []);
});
