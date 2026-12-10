// Choosing which two routes to compare.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toggleSelection, addSelection, setSlot } from './compareSelection.js';

test('toggling adds and removes, with at most two', () => {
  assert.deepEqual(toggleSelection([], 'a'), ['a']);
  assert.deepEqual(toggleSelection(['a'], 'b'), ['a', 'b']);
  assert.deepEqual(toggleSelection(['a', 'b'], 'c'), ['a', 'b']);
  assert.deepEqual(toggleSelection(['a', 'b'], 'a'), ['b']);
  assert.deepEqual(toggleSelection(['', 'b'], 'a'), ['b', 'a']);
});

test('"Compare Route" always includes that route', () => {
  assert.deepEqual(addSelection([], 'a'), ['a']);
  assert.deepEqual(addSelection(['a', 'b'], 'a'), ['a', 'b']);
  assert.deepEqual(addSelection(['a', 'b'], 'c'), ['a', 'c']);
});

test('the two drop-downs can never hold the same route', () => {
  assert.deepEqual(setSlot([], 1, 'b'), ['', 'b']);
  assert.deepEqual(setSlot(['a', 'b'], 0, 'c'), ['c', 'b']);
  assert.deepEqual(setSlot(['a', 'b'], 0, 'b'), ['b', '']);
});
