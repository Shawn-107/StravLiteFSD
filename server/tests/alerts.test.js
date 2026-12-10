// Notifications for hazards near saved routes.
import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Alert from '../models/Alert.js';
import Route from '../models/Route.js';
import User from '../models/User.js';
import { seedDatabase, DEMO_IDS } from '../seedData.js';
import {
  connectTestDatabase,
  clearDatabase,
  startServer,
  stopServer,
  request,
} from './helpers.js';

const { users: U, routes: R } = DEMO_IDS;
let cubbonPoint;
let hebbalPoint;

before(async () => {
  await connectTestDatabase();
  await startServer();
});

after(async () => {
  await stopServer();
  await mongoose.disconnect();
});

beforeEach(async () => {
  await clearDatabase();
  await seedDatabase();
  await Alert.deleteMany({});
  const first = async (id) => [...(await Route.findById(id).lean()).geometry.coordinates[0]];
  cubbonPoint = await first(R.cubbon);
  hebbalPoint = await first(R.hebbal);
});

async function report(userId, coordinates, hazardType = 'flooding') {
  const res = await request('POST', '/api/reports', {
    userId,
    body: { hazardType, location: { type: 'Point', coordinates }, personallyObserved: true },
  });
  assert.equal(res.status, 201);
  return res.body.data._id;
}

const recipients = async (reportId) =>
  (await Alert.find({ reportId })).map((alert) => String(alert.recipientId)).sort();

describe('creating alerts', () => {
  test('tells everyone who saved a nearby route, except the reporter', async () => {
    // Cubbon is saved by aarav and meera.
    const byAarav = await report(U.aarav, cubbonPoint);
    const byKabir = await report(U.kabir, cubbonPoint);

    assert.deepEqual(await recipients(byAarav), [U.meera]);
    assert.deepEqual(await recipients(byKabir), [U.aarav, U.meera].sort());
  });

  test('says nothing when nobody saved a nearby route', async () => {
    const id = await report(U.aarav, hebbalPoint);

    assert.deepEqual(await recipients(id), []);
  });

  test('sends one alert even when two saved routes are affected', async () => {
    const copy = (await Route.findById(R.cubbon).lean()).geometry;
    const twin = await Route.create({
      name: 'Twin Route',
      location: 'Test',
      activityType: 'running',
      distanceKm: 2,
      geometry: copy,
    });
    await User.updateOne({ _id: U.aarav }, { $addToSet: { savedRoutes: twin._id } });

    const id = await report(U.kabir, cubbonPoint);

    const mine = await Alert.find({ reportId: id, recipientId: U.aarav });
    assert.equal(mine.length, 1);
    assert.deepEqual(mine[0].routeIds.map(String).sort(), [R.cubbon, String(twin._id)].sort());
  });

  test('moving a report notifies the new area and withdraws the old alerts', async () => {
    const id = await report(U.kabir, cubbonPoint);
    await Alert.updateMany({ reportId: id }, { isRead: true });
    const move = (coordinates) =>
      request('PATCH', `/api/reports/${id}`, {
        userId: U.kabir,
        body: { location: { type: 'Point', coordinates } },
      });

    await move(hebbalPoint);
    assert.deepEqual(await recipients(id), []);

    await move(cubbonPoint);
    assert.deepEqual(await recipients(id), [U.aarav, U.meera].sort());
  });

  test('editing only the description sends nothing new', async () => {
    const id = await report(U.kabir, cubbonPoint);
    await Alert.deleteMany({ recipientId: U.aarav });

    await request('PATCH', `/api/reports/${id}`, {
      userId: U.kabir,
      body: { description: 'More detail' },
    });

    assert.deepEqual(await recipients(id), [U.meera]);
  });
});

describe('reading and managing alerts', () => {
  const list = async (userId) => (await request('GET', '/api/alerts', { userId })).body.data;

  test('shows only your own, newest first, with route names', async () => {
    await report(U.kabir, cubbonPoint);
    await report(U.kabir, cubbonPoint, 'construction');

    const alerts = await list(U.aarav);

    assert.equal(alerts.length, 2);
    assert.ok(alerts[0].createdAt >= alerts[1].createdAt);
    assert.equal(alerts[0].routeIds[0].name, 'Cubbon Park Loop');
    assert.equal(alerts[0].isRead, false);
    assert.equal((await list(U.kabir)).length, 0);
  });

  test('can be marked read and deleted by the owner only', async () => {
    await report(U.kabir, cubbonPoint);
    const [alert] = await list(U.aarav);
    const call = (method, userId, body) =>
      request(method, `/api/alerts/${alert._id}`, { userId, body });

    assert.equal((await call('PATCH', U.meera, { isRead: true })).status, 403);
    assert.equal((await call('DELETE', U.meera)).status, 403);

    assert.equal((await call('PATCH', U.aarav, { isRead: true })).status, 200);
    assert.equal((await list(U.aarav))[0].isRead, true);

    assert.equal((await call('DELETE', U.aarav)).status, 200);
    assert.equal((await list(U.aarav)).length, 0);
  });

  test('rejects bad requests', async () => {
    await report(U.kabir, cubbonPoint);
    const [alert] = await list(U.aarav);

    const bad = await request('PATCH', `/api/alerts/${alert._id}`, {
      userId: U.aarav,
      body: { isRead: 'yes' },
    });
    assert.equal(bad.status, 400);
    assert.equal((await request('DELETE', '/api/alerts/abc', { userId: U.aarav })).status, 400);
    assert.equal((await request('DELETE', `/api/alerts/${U.aarav}`, { userId: U.aarav })).status, 404);
    assert.equal((await request('GET', '/api/alerts')).status, 401);
  });
});
