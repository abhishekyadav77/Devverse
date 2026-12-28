import assert from 'node:assert/strict';
import test from 'node:test';
import { publishProblems } from '../utils/publish.js';
import { publishProblems as editorProblems } from '../../client/src/utils/publish.js';

test('independently deployable editor and API enforce the same publishing rules', () => {
  const complete = { title: 'Title', category: 'css', coverImage: '/cover.jpg' };
  for (const fields of [
    {},
    complete,
    { ...complete, title: ' four ' },
    { ...complete, category: null },
    { ...complete, coverImage: ' ' },
  ]) {
    for (const length of [49, 50]) {
      assert.deepEqual(publishProblems(fields, length), editorProblems(fields, length));
    }
  }
});
