import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tagNameTaken } from '../src/core/tags.js';

const tags = [{ id: 'p', name: 'Plants' }, { id: 't', name: 'Daily tidy' }];

test('a tag name is taken by another tag, ignoring capitals and spaces around it', () => {
  assert.equal(tagNameTaken(tags, ' plants ', 't'), true);
  assert.equal(tagNameTaken(tags, 'Garden', 't'), false);
});

test('renaming a tag to its own name (or a new capitalisation of it) is fine', () => {
  assert.equal(tagNameTaken(tags, 'PLANTS', 'p'), false);
});

test('for a new tag every existing name counts', () => {
  assert.equal(tagNameTaken(tags, 'daily tidy', null), true);
});
