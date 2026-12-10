// Dropping a pin near the chosen route puts it exactly on the line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { snapToRoute, snapRange } from './snapToRoute.js';
// The server's own measurement, so both sides agree on "on the route".
import { distanceToRouteMetres } from '../../../server/services/proximity.js';

// A north-south line about 1.1 km long.
const line = [
  [77.59, 12.97],
  [77.59, 12.98],
];
const metresEast = (metres) => [77.59 + metres / (111195 * Math.cos(0.2265)), 12.975];

test('a nearby tap moves onto the line', () => {
  const result = snapToRoute(metresEast(80), line, 100);

  assert.equal(result.snapped, true);
  assert.ok(distanceToRouteMetres(result.coordinates, line) < 1);
  assert.ok(Math.abs(result.coordinates[1] - 12.975) < 0.0001, 'stays level with the tap');
});

test('a tap far from the line stays where it was', () => {
  const tapped = metresEast(300);

  assert.deepEqual(snapToRoute(tapped, line, 100), { coordinates: tapped, snapped: false });
});

test('the snapping range is at least 100 m and grows when zoomed out', () => {
  assert.equal(snapRange(12.97, 17), 100);
  assert.ok(snapRange(12.97, 12) > 500);
});
