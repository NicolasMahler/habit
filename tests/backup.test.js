import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildExport, parseImport } from '../src/core/backup.js';

const data = {
  items: [{ id: 'k', kind: 'chore', name: 'Tidy kitchen', tagIds: ['t'], rhythm: { n: 2, unit: 'days' }, inUpNext: true, linkTagId: null, createdAt: '2026-12-01T00:00:00.000Z' }],
  logs: [{ id: 'l', itemId: 'k', at: '2026-12-02T09:00:00.000Z', fromLogId: null }],
  tags: [{ id: 't', name: 'Daily tidy' }],
  settings: { appearance: 'night', lastBackupAt: null, upNextFilter: 't' },
};

test('export then import round-trips the data', () => {
  const file = buildExport(data, '2026-12-02T10:00:00.000Z');
  assert.equal(file.app, 'rhythm');
  assert.equal(file.version, 1);
  assert.equal(file.exportedAt, '2026-12-02T10:00:00.000Z');
  assert.deepEqual(parseImport(JSON.stringify(file)), data);
});

test('missing settings fields fall back to defaults', () => {
  const file = { ...buildExport(data, 'x'), settings: {} };
  assert.deepEqual(parseImport(JSON.stringify(file)).settings, { appearance: 'auto', lastBackupAt: null, upNextFilter: null });
});

test('invalid JSON is rejected with a readable message', () => {
  assert.throws(() => parseImport('nope'), { message: "This file isn't valid JSON" });
});

test('a JSON file from something else is rejected', () => {
  assert.throws(() => parseImport('{"app":"strength-tracker","version":1}'), { message: "This isn't a Rhythm backup" });
});

test('a future backup version is rejected', () => {
  assert.throws(() => parseImport('{"app":"rhythm","version":2}'), { message: 'Unsupported backup version: 2' });
});

test('an incomplete backup is rejected', () => {
  assert.throws(() => parseImport('{"app":"rhythm","version":1,"items":[]}'), { message: 'This backup is incomplete' });
});

test('a damaged backup is rejected', () => {
  const bad = { ...buildExport(data, 'x'), logs: [{ itemId: 'k' }] };
  assert.throws(() => parseImport(JSON.stringify(bad)), { message: 'This backup is damaged' });
});
