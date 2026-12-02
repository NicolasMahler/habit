import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PALETTES, resolveAppearance } from '../src/core/theme.js';

test('auto follows the phone, day and night are fixed', () => {
  assert.equal(resolveAppearance('auto', true), 'night');
  assert.equal(resolveAppearance('auto', false), 'day');
  assert.equal(resolveAppearance('day', true), 'day');
  assert.equal(resolveAppearance('night', false), 'night');
  assert.equal(resolveAppearance(undefined, true), 'night');
});

test('palettes match the spec §8 table', () => {
  const pick = (p) => [p.bg, p.text, p.muted, p.chip, p.accent, p.track, p.nav];
  assert.deepEqual(pick(PALETTES.day), ['#f4f2ee', '#24303a', '#8a929a', '#e7e3db', '#2f5a72', '#e2ded6', '#fbfaf8']);
  assert.deepEqual(pick(PALETTES.night), ['#1b2027', '#e4e8ec', '#7f8994', '#262d36', '#d3a66f', '#2a323c', '#20262e']);
  assert.deepEqual([PALETTES.day.warmFrom, PALETTES.day.warmTo], ['#d7b88c', '#a86b3c']);
  assert.deepEqual([PALETTES.night.warmFrom, PALETTES.night.warmTo], ['#a87a45', '#e0b47c']);
  assert.deepEqual([PALETTES.day.coolFrom, PALETTES.day.coolTo], ['#9db7c4', '#2f5a72']);
  assert.deepEqual([PALETTES.night.coolFrom, PALETTES.night.coolTo], ['#3f6378', '#7fa6bd']);
  assert.equal(PALETTES.night.sheet, '#232a33');
});

test('no palette colour is red (anti-goal: nothing that reads as failure)', () => {
  const reddish = (hex) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return r > 180 && g < 90 && b < 90; };
  for (const p of Object.values(PALETTES)) for (const v of Object.values(p)) assert.equal(reddish(v), false, v);
});

test('launch resolves the cached setting against the phone now, so Auto never flashes the old mode', async () => {
  const { launchMode } = await import('../src/core/theme.js');
  assert.equal(launchMode('auto', true), 'night');
  assert.equal(launchMode('auto', false), 'day');
  assert.equal(launchMode('day', true), 'day');
  assert.equal(launchMode(null, true), 'night'); // first launch: nothing cached
});
