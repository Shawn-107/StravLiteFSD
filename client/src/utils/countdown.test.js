// The countdown is worked out from the clock, so it cannot drift.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { secondsLeft } from './countdown.js';

test('rounds up to whole seconds and never goes below zero', () => {
  assert.equal(secondsLeft(30000, 0), 30);
  assert.equal(secondsLeft(30000, 1), 30);
  assert.equal(secondsLeft(30000, 1000), 29);
  assert.equal(secondsLeft(30000, 29999), 1);
  assert.equal(secondsLeft(30000, 30000), 0);
  assert.equal(secondsLeft(30000, 45000), 0);
});
