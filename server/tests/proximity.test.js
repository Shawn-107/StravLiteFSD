// Is a hazard within 50 m of any part of a route line?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distanceToRouteMetres, isNearRoute } from '../services/proximity.js';

// A straight north-south line about 1.1 km long. Offsets in metres are turned
// into degrees by hand, so the test does not rely on the library it checks.
const METRES_PER_DEGREE = 111195;
const LAT = 12.97;
const LNG = 77.59;
const line = [
  [LNG, LAT],
  [LNG, LAT + 0.01],
];
const eastOfMiddle = (metres) => [
  LNG + metres / (METRES_PER_DEGREE * Math.cos((LAT * Math.PI) / 180)),
  LAT + 0.005,
];
const northOfEnd = (metres) => [LNG, LAT + 0.01 + metres / METRES_PER_DEGREE];

test('a point on the line is 0 m away', () => {
  assert.ok(distanceToRouteMetres(eastOfMiddle(0), line) < 0.5);
});

test('measures to the middle of a segment, not just to the corner points', () => {
  // The nearest corner is more than 500 m away.
  const distance = distanceToRouteMetres(eastOfMiddle(30), line);

  assert.ok(Math.abs(distance - 30) < 0.5, `got ${distance}`);
});

test('49 m is near and 51 m is not (beside the line)', () => {
  assert.equal(isNearRoute(eastOfMiddle(49), line), true);
  assert.equal(isNearRoute(eastOfMiddle(-49), line), true);
  assert.equal(isNearRoute(eastOfMiddle(51), line), false);
  assert.equal(isNearRoute(eastOfMiddle(-51), line), false);
});

test('49 m is near and 51 m is not (past the end of the line)', () => {
  assert.equal(isNearRoute(northOfEnd(49), line), true);
  assert.equal(isNearRoute(northOfEnd(51), line), false);
});
