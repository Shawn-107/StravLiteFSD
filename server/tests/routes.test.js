// Route list and details, verification checks and the seeded demo scenarios.
import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Report from '../models/Report.js';
import Check from '../models/Check.js';
import { seedDatabase, DEMO_IDS } from '../seedData.js';
import {
  connectTestDatabase,
  clearDatabase,
  startServer,
  stopServer,
  request,
} from './helpers.js';

const { users: U, routes: R, reports: H } = DEMO_IDS;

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
});

const list = async (query = '') => (await request('GET', `/api/routes${query}`)).body.data;
const details = async (id, query = '') =>
  (await request('GET', `/api/routes/${id}${query}`)).body.data;
const names = (routes) => routes.map((route) => route.name.split(' ')[0]);
const levels = (routes) =>
  Object.fromEntries(routes.map((route) => [route.name.split(' ')[0], route.risk.level]));
const findHazard = (route, id) => route.hazards.find((hazard) => hazard._id === id);

describe('route list', () => {
  test('shows the intended demo risk levels by day and by night', async () => {
    assert.deepEqual(levels(await list('?time=day')), {
      Cubbon: 'high',
      Ulsoor: 'high',
      Lalbagh: 'low',
      Indiranagar: 'unknown',
      Sankey: 'low',
      Palace: 'unknown',
    });
    assert.equal(levels(await list('?time=night')).Sankey, 'high');
  });

  test('gives each card its geometry, counts and last community check', async () => {
    const cubbon = (await list()).find((route) => route._id === R.cubbon);

    assert.ok(cubbon.geometry.coordinates.length > 2);
    assert.equal(cubbon.risk.hazardCount, 1);
    assert.ok(cubbon.risk.lastCommunityCheckAt);
    assert.equal(cubbon.hazards, undefined);
  });

  test('searches name and location without caring about capitals', async () => {
    assert.deepEqual(names(await list('?search=LAKE')), ['Ulsoor']);
    assert.deepEqual(names(await list('?search=malleshwaram')), ['Sankey']);
    assert.deepEqual(await list('?search=nowhere'), []);
    // Characters that are special in patterns are treated as plain text.
    assert.deepEqual(await list('?search=.*('), []);
  });

  test('filters by activity, distance and risk', async () => {
    assert.deepEqual(names(await list('?activity=cycling')), ['Indiranagar', 'Palace']);
    assert.deepEqual(names(await list('?minKm=5')), ['Palace']);
    assert.ok((await list('?maxKm=3')).every((route) => route.distanceKm <= 3));
    assert.deepEqual(names(await list('?risk=low')), ['Lalbagh', 'Sankey']);
  });

  test('combines filters', async () => {
    assert.deepEqual(names(await list('?activity=running&risk=high&search=park')), ['Cubbon']);
    assert.deepEqual(await list('?activity=cycling&risk=low'), []);
    assert.deepEqual(names(await list('?risk=high&time=night')), ['Cubbon', 'Sankey', 'Ulsoor']);
  });

  test('sorts by name, distance and risk', async () => {
    const byName = (await list()).map((route) => route.name);
    assert.deepEqual(byName, [...byName].sort());

    const byDistance = (await list('?sort=distance')).map((route) => route.distanceKm);
    assert.deepEqual(byDistance, [...byDistance].sort((a, b) => a - b));

    const byRisk = (await list('?sort=risk')).map((route) => route.risk.level);
    assert.deepEqual(byRisk, ['low', 'low', 'unknown', 'unknown', 'high', 'high']);
  });

  test('rejects values it does not understand', async () => {
    for (const query of ['activity=swim', 'risk=safe', 'sort=random', 'time=dusk', 'minKm=abc']) {
      const res = await request('GET', `/api/routes?${query}`);
      assert.equal(res.status, 400, query);
    }
  });
});

describe('route details', () => {
  test('includes nearby hazards with their status and history', async () => {
    const lalbagh = await details(R.lalbagh);

    assert.equal(lalbagh.hazards.length, 2);
    assert.equal(findHazard(lalbagh, H.lalbaghAnimals).status, 'resolved');
    assert.equal(findHazard(lalbagh, H.lalbaghConstruction).status, 'outdated');
    const animals = findHazard(lalbagh, H.lalbaghAnimals);
    assert.deepEqual(animals.confirmations, { stillThere: 0, cleared: 2 });
    assert.equal(animals.history.length, 2);
    assert.ok(animals.history[0].user.name);
    assert.ok(animals.lastVerifiedAt);
    assert.ok(animals.validUntil);
  });

  test('marks daytime poor lighting as information only', async () => {
    const day = await details(R.sankey, '?time=day');
    const night = await details(R.sankey, '?time=night');

    assert.equal(findHazard(day, H.sankeyLighting).affectsRisk, false);
    assert.equal(findHazard(night, H.sankeyLighting).affectsRisk, true);
  });

  test('returns 400 for a bad ID and 404 for a missing route', async () => {
    assert.equal((await request('GET', '/api/routes/abc')).status, 400);
    assert.equal((await request('GET', `/api/routes/${U.aarav}`)).status, 404);
  });

  test('reports can be listed for one route', async () => {
    const res = await request('GET', `/api/reports?routeId=${R.lalbagh}`);

    assert.deepEqual(
      res.body.data.map((report) => report._id).sort(),
      [H.lalbaghAnimals, H.lalbaghConstruction].sort()
    );
    assert.ok(res.body.data[0].status);
  });
});

describe('a new report', () => {
  test('says which routes are within 50 m and changes their risk', async () => {
    const lalbagh = await details(R.lalbagh);
    const onLalbagh = lalbagh.geometry.coordinates[0];

    const res = await request('POST', '/api/reports', {
      userId: U.aarav,
      body: {
        hazardType: 'flooding',
        location: { type: 'Point', coordinates: onLalbagh },
        personallyObserved: true,
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, 'unverified');
    assert.deepEqual(res.body.data.affectedRoutes.map((route) => route._id), [R.lalbagh]);
    assert.equal((await details(R.lalbagh)).risk.level, 'unknown');
  });

  test('far from every route affects none', async () => {
    const res = await request('POST', '/api/reports', {
      userId: U.aarav,
      body: {
        hazardType: 'flooding',
        location: { type: 'Point', coordinates: [77.7, 12.8] },
        personallyObserved: true,
      },
    });

    assert.deepEqual(res.body.data.affectedRoutes, []);
  });
});

describe('report checks', () => {
  const submit = (reportId, userId, checkType) =>
    request('POST', `/api/reports/${reportId}/checks`, { userId, body: { checkType } });

  test('confirming moves unverified to active and restarts the validity period', async () => {
    const before = await Report.findById(H.indiranagarConstruction);

    const res = await submit(H.indiranagarConstruction, U.meera, 'still_there');

    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, 'active');
    const after = await Report.findById(H.indiranagarConstruction);
    assert.ok(after.validityStartedAt > before.validityStartedAt);
    assert.equal((await details(R.indiranagar)).risk.level, 'high');
  });

  test('"cleared" does not restart the validity period', async () => {
    const before = await Report.findById(H.indiranagarConstruction);

    const res = await submit(H.indiranagarConstruction, U.meera, 'cleared');

    assert.equal(res.body.data.status, 'unverified');
    const after = await Report.findById(H.indiranagarConstruction);
    assert.deepEqual(after.validityStartedAt, before.validityStartedAt);
  });

  test('two users clearing it resolves it and updates the route', async () => {
    await submit(H.indiranagarConstruction, U.meera, 'cleared');
    const res = await submit(H.indiranagarConstruction, U.aarav, 'cleared');

    assert.equal(res.body.data.status, 'resolved');
    // Indiranagar already had a recent route check.
    assert.equal((await details(R.indiranagar)).risk.level, 'low');
  });

  test('confirming an outdated report brings it back', async () => {
    const res = await submit(H.lalbaghConstruction, U.meera, 'still_there');

    assert.equal(res.body.data.status, 'active');
  });

  test('the author cannot check their own report', async () => {
    const res = await submit(H.indiranagarConstruction, U.kabir, 'still_there');

    assert.equal(res.status, 403);
    assert.equal(await Check.countDocuments({ reportId: H.indiranagarConstruction }), 0);
  });

  test('the same answer cannot be sent twice in a row', async () => {
    await submit(H.indiranagarConstruction, U.meera, 'still_there');
    const again = await submit(H.indiranagarConstruction, U.meera, 'still_there');

    assert.equal(again.status, 409);
    assert.equal(await Check.countDocuments({ reportId: H.indiranagarConstruction }), 1);
  });

  test('the same answer is allowed again after someone else disagrees', async () => {
    await submit(H.indiranagarConstruction, U.meera, 'cleared');
    await submit(H.indiranagarConstruction, U.aarav, 'still_there');

    const again = await submit(H.indiranagarConstruction, U.meera, 'cleared');

    assert.equal(again.status, 201);
    assert.equal(again.body.data.status, 'disputed');
  });

  test('the same answer is allowed again once the old one has expired', async () => {
    // meera confirmed the lighting 24 hours ago; make that older than 30 days.
    await Check.collection.updateMany(
      { reportId: new mongoose.Types.ObjectId(H.sankeyLighting) },
      { $set: { createdAt: new Date(Date.now() - 31 * 24 * 3600000) } }
    );

    const res = await submit(H.sankeyLighting, U.meera, 'still_there');

    assert.equal(res.status, 201);
  });

  test('rejects bad input', async () => {
    assert.equal((await submit(H.cubbonFlooding, U.kabir, 'no_problems')).status, 400);
    assert.equal((await submit(H.cubbonFlooding, U.kabir, 'maybe')).status, 400);
    assert.equal((await submit('abc', U.kabir, 'cleared')).status, 400);
    assert.equal((await submit(U.aarav, U.kabir, 'cleared')).status, 404);
    assert.equal((await submit(H.cubbonFlooding, undefined, 'cleared')).status, 401);
  });
});

describe('route checks', () => {
  const submit = (routeId, userId, checkType = 'no_problems') =>
    request('POST', `/api/routes/${routeId}/checks`, { userId, body: { checkType } });

  test('"no problems seen" can turn unknown into low', async () => {
    const res = await submit(R.hebbal, U.aarav);

    assert.equal(res.status, 201);
    assert.equal(res.body.data.risk.level, 'low');
  });

  test('"no problems seen" never clears a hazard', async () => {
    const res = await submit(R.cubbon, U.kabir);

    assert.equal(res.body.data.risk.level, 'high');
    assert.equal(findHazard(res.body.data, H.cubbonFlooding).status, 'active');
  });

  test('rejects bad input', async () => {
    assert.equal((await submit(R.hebbal, U.aarav, 'cleared')).status, 400);
    assert.equal((await submit('abc', U.aarav)).status, 400);
    assert.equal((await submit(U.aarav, U.aarav)).status, 404);
    assert.equal((await submit(R.hebbal, undefined)).status, 401);
  });
});
