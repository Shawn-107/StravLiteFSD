// Checks done in the browser before a report is sent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateReportForm, firstInvalidField, toReportBody } from './reportForm.js';

const good = {
  latitude: '12.9763',
  longitude: '77.5929',
  hazardType: 'flooding',
  description: '',
  observed: true,
};

test('a complete form has no errors', () => {
  assert.deepEqual(validateReportForm(good), {});
});

test('an empty form flags every required field, in screen order', () => {
  const errors = validateReportForm({
    latitude: '',
    longitude: '',
    hazardType: '',
    description: '',
    observed: false,
  });

  assert.deepEqual(Object.keys(errors), ['location', 'hazardType', 'observed']);
  assert.match(errors.location, /drop a pin/i);
  assert.equal(firstInvalidField(errors), 'location');
});

test('with one coordinate filled, only the other is flagged', () => {
  const errors = validateReportForm({ ...good, longitude: '' });

  assert.deepEqual(Object.keys(errors), ['longitude']);
});

test('rejects coordinates that are not numbers or are out of range', () => {
  for (const latitude of ['abc', '91', '-91', ' ']) {
    assert.ok(validateReportForm({ ...good, latitude }).latitude, latitude);
  }
  for (const longitude of ['181', '-181', '77.5.1']) {
    assert.ok(validateReportForm({ ...good, longitude }).longitude, longitude);
  }
});

test('limits the description to 300 characters', () => {
  assert.deepEqual(validateReportForm({ ...good, description: 'a'.repeat(300) }), {});
  assert.ok(validateReportForm({ ...good, description: 'a'.repeat(301) }).description);
});

test('focuses the first wrong field on screen', () => {
  assert.equal(firstInvalidField({ observed: 'x', description: 'y' }), 'description');
  assert.equal(firstInvalidField({}), undefined);
});

test('builds GeoJSON with longitude first and keeps every digit', () => {
  const body = toReportBody({ ...good, latitude: '12.976349999999998' });

  assert.deepEqual(body.location, { type: 'Point', coordinates: [77.5929, 12.976349999999998] });
  assert.equal(body.personallyObserved, true);
});
