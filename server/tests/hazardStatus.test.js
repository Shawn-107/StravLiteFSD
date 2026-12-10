// The rules that turn a report and its checks into a status.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getReportStatus } from '../services/hazardStatus.js';

const NOW = new Date('2026-12-10T12:00:00Z');
const hoursAgo = (hours) => new Date(NOW.getTime() - hours * 3600000);

// Flooding stays current for 24 hours.
const report = (changes = {}) => ({
  createdBy: 'author',
  hazardType: 'flooding',
  validityStartedAt: hoursAgo(5),
  ...changes,
});
const still = (userId, hours, extra) => ({
  userId,
  checkType: 'still_there',
  createdAt: hoursAgo(hours),
  ...extra,
});
const cleared = (userId, hours, extra) => ({
  userId,
  checkType: 'cleared',
  createdAt: hoursAgo(hours),
  ...extra,
});

const status = (checks, changes) => getReportStatus(report(changes), checks, NOW);

test('a new report is unverified', () => {
  assert.equal(status([]), 'unverified');
});

test('another user confirming it makes it active', () => {
  assert.equal(status([still('b', 1)]), 'active');
});

test('the author cannot verify their own report', () => {
  assert.equal(status([still('author', 1)]), 'unverified');
  assert.equal(status([cleared('author', 1), cleared('b', 1)]), 'unverified');
});

test('one "cleared" with no "still there" stays unverified', () => {
  assert.equal(status([cleared('b', 1)]), 'unverified');
});

test('"still there" and "cleared" from different users is disputed', () => {
  assert.equal(status([still('b', 2), cleared('c', 1)]), 'disputed');
});

test('two users saying "cleared" resolves it', () => {
  assert.equal(status([cleared('b', 2), cleared('c', 1)]), 'resolved');
});

test('the same user saying "cleared" twice does not resolve it', () => {
  assert.equal(status([cleared('b', 2), cleared('b', 1)]), 'unverified');
});

test('only the latest check from each user counts', () => {
  // b changed their mind, so there is no "still there" left.
  assert.equal(status([still('b', 3), cleared('b', 2), cleared('c', 1)]), 'resolved');
  assert.equal(status([cleared('b', 3), still('b', 1)]), 'active');
});

test('an older "still there" does not block resolution', () => {
  assert.equal(status([still('b', 4), cleared('c', 3), cleared('d', 2)]), 'resolved');
});

test('both "cleared" checks must be newer than the latest "still there"', () => {
  assert.equal(status([cleared('c', 3), still('b', 2), cleared('d', 1)]), 'disputed');
});

test('a newer "still there" reopens a resolved report', () => {
  const checks = [cleared('b', 4), cleared('c', 3), still('d', 1)];

  assert.equal(status(checks), 'disputed');
});

test('past its validity period a report is outdated, not resolved', () => {
  assert.equal(status([], { validityStartedAt: hoursAgo(25) }), 'outdated');
  assert.equal(status([cleared('b', 1)], { validityStartedAt: hoursAgo(25) }), 'outdated');
});

test('the validity period depends on the hazard type', () => {
  const age = { validityStartedAt: hoursAgo(13) };

  assert.equal(status([], { ...age, hazardType: 'stray_animals' }), 'outdated'); // 12 h
  assert.equal(status([], { ...age, hazardType: 'flooding' }), 'unverified'); // 24 h
});

test('exactly at the limit a report is still current', () => {
  assert.equal(status([], { validityStartedAt: hoursAgo(24) }), 'unverified');
});

test('resolved is checked before outdated', () => {
  const checks = [cleared('b', 50), cleared('c', 40)];

  assert.equal(status(checks, { validityStartedAt: hoursAgo(60) }), 'resolved');
});

test('outdated is checked before disputed and active', () => {
  const changes = { validityStartedAt: hoursAgo(30) };

  assert.equal(status([still('b', 30), cleared('c', 1)], changes), 'outdated');
});

test('expired checks do not make a report active or disputed', () => {
  // c's check is 30 hours old, so only b's recent one counts.
  assert.equal(status([cleared('c', 30), still('b', 1)]), 'active');
  assert.equal(status([still('c', 30), cleared('b', 1)]), 'unverified');
});

test('invalidated checks are ignored', () => {
  const old = { invalidated: true };

  assert.equal(status([still('b', 2, old), cleared('c', 1, old), cleared('d', 1, old)]), 'unverified');
});
