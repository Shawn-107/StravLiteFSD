// Text and filter helpers used by the pages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timeAgo, defaultTimeOfDay, routeQuery } from './format.js';

const NOW = new Date('2026-12-10T12:00:00Z');
const minutesAgo = (minutes) => new Date(NOW - minutes * 60000).toISOString();

test('describes how long ago something happened', () => {
  assert.equal(timeAgo(minutesAgo(0), NOW), 'just now');
  assert.equal(timeAgo(minutesAgo(1), NOW), '1 minute ago');
  assert.equal(timeAgo(minutesAgo(59), NOW), '59 minutes ago');
  assert.equal(timeAgo(minutesAgo(120), NOW), '2 hours ago');
  assert.equal(timeAgo(minutesAgo(60 * 24 * 10), NOW), '10 days ago');
});

test('uses night from 6 pm to 6 am on the device clock', () => {
  const at = (hour) => defaultTimeOfDay(new Date(2026, 11, 10, hour));

  assert.deepEqual([at(5), at(6), at(17), at(18)], ['night', 'day', 'day', 'night']);
});

test('turns the chosen filters into API parameters, leaving out empty ones', () => {
  assert.deepEqual(routeQuery({}, 'day'), { time: 'day' });
  assert.deepEqual(
    routeQuery(
      { search: ' lake ', activity: 'running', distance: 'medium', risk: 'high', sort: 'risk' },
      'night'
    ),
    {
      time: 'night',
      search: 'lake',
      activity: 'running',
      minKm: 3,
      maxKm: 5,
      risk: 'high',
      sort: 'risk',
    }
  );
  assert.deepEqual(routeQuery({ distance: 'nonsense' }, 'day'), { time: 'day' });
});
