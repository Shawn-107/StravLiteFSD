// Health check, demo users and general error handling.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import User from '../models/User.js';
import {
  TEST_URI,
  connectTestDatabase,
  clearDatabase,
  startServer,
  stopServer,
  request,
} from './helpers.js';

before(async () => {
  await connectTestDatabase();
  await clearDatabase();
  await startServer();
});

after(async () => {
  await stopServer();
  await mongoose.disconnect();
});

test('health check reports a connected database', async () => {
  const res = await request('GET', '/api/health');

  assert.equal(res.status, 200);
  assert.deepEqual(res.body, {
    success: true,
    data: { status: 'ok', database: 'connected' },
  });
});

test('health check returns 503 when the database is disconnected', async () => {
  await mongoose.disconnect();
  const res = await request('GET', '/api/health');
  await mongoose.connect(TEST_URI);

  assert.equal(res.status, 503);
  assert.equal(res.body.success, false);
});

test('user list gives names for the switcher but no emergency contacts', async () => {
  await User.create({
    name: 'Test Runner',
    avatar: 'TR',
    preferredActivity: 'running',
    emergencyContacts: [{ name: 'A Contact', relationship: 'Friend', phone: '+91 00000 00000' }],
  });

  const res = await request('GET', '/api/users');

  assert.equal(res.status, 200);
  assert.equal(res.body.data.length, 1);
  assert.equal(res.body.data[0].name, 'Test Runner');
  assert.equal(res.body.data[0].emergencyContacts, undefined);
});

test('unknown API address returns a JSON 404', async () => {
  const res = await request('GET', '/api/does-not-exist');

  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
  assert.match(res.body.error.message, /not found/i);
});

test('badly formed JSON returns 400', async () => {
  const res = await request('POST', '/api/reports', { rawBody: '{"hazardType":' });

  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.match(res.body.error.message, /json/i);
});

test('only the configured frontend origin is allowed by CORS', async () => {
  const res = await request('GET', '/api/health', {
    headers: { Origin: 'http://somewhere-else.example' },
  });

  assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:5173');
});
