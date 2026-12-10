// The three reported risk levels: high, low and unknown.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getRouteRisk } from '../services/routeRisk.js';

const NOW = new Date('2026-12-10T12:00:00Z');
const hoursAgo = (hours) => new Date(NOW.getTime() - hours * 3600000);

const hazard = (status, hazardType = 'flooding') => ({ status, hazardType });
const checked = (hours) => [{ checkType: 'no_problems', createdAt: hoursAgo(hours) }];

const risk = (hazards, routeChecks = [], timeOfDay = 'day') =>
  getRouteRisk({ hazards, routeChecks, timeOfDay, now: NOW });

test('no information at all is unknown, never low', () => {
  assert.equal(risk([]).level, 'unknown');
});

test('a route check in the last 24 hours with no concerns is low', () => {
  assert.equal(risk([], checked(1)).level, 'low');
  assert.equal(risk([], checked(24)).level, 'low');
  assert.equal(risk([], checked(25)).level, 'unknown');
});

test('active and disputed hazards are high, even after a recent route check', () => {
  assert.equal(risk([hazard('active')], checked(1)).level, 'high');
  assert.equal(risk([hazard('disputed')], checked(1)).level, 'high');
});

test('an unverified hazard blocks low and gives unknown', () => {
  const result = risk([hazard('unverified')], checked(1));

  assert.equal(result.level, 'unknown');
  assert.equal(result.hazardCount, 1);
});

test('high wins over unverified', () => {
  assert.equal(risk([hazard('unverified'), hazard('active')]).level, 'high');
});

test('outdated and resolved reports do not block low', () => {
  const result = risk([hazard('outdated'), hazard('resolved')], checked(1));

  assert.equal(result.level, 'low');
  assert.equal(result.hazardCount, 0);
  assert.equal(result.outdatedCount, 1);
});

test('poor lighting counts at night only', () => {
  const lighting = [hazard('active', 'poor_lighting')];

  const day = risk(lighting, checked(1), 'day');
  const night = risk(lighting, checked(1), 'night');

  assert.equal(day.level, 'low');
  assert.equal(day.hazardCount, 0);
  assert.equal(night.level, 'high');
  assert.equal(night.hazardCount, 1);
});

test('counts each kind of hazard that affects the chosen time', () => {
  const result = risk([hazard('active'), hazard('disputed'), hazard('unverified')]);

  assert.deepEqual(
    [result.activeCount, result.disputedCount, result.unverifiedCount, result.hazardCount],
    [1, 1, 1, 3]
  );
});

test('uses the newest route check and explains the result', () => {
  const result = risk([], [...checked(30), ...checked(2)]);

  assert.equal(result.level, 'low');
  assert.deepEqual(result.lastRouteCheckAt, hoursAgo(2));
  assert.ok(result.reason.length > 0);
});
