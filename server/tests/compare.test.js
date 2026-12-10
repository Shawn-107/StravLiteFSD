// Comparing two routes and when one is suggested.
import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { suggestRoute } from '../services/compare.js';
import { seedDatabase, DEMO_IDS } from '../seedData.js';
import {
  connectTestDatabase,
  clearDatabase,
  startServer,
  stopServer,
  request,
} from './helpers.js';

const { routes: R } = DEMO_IDS;
const route = (id, level) => ({ _id: id, name: `Route ${id}`, risk: { level } });

describe('suggestion rule', () => {
  test('suggests the low route when only one is low', () => {
    for (const other of ['high', 'unknown']) {
      const result = suggestRoute([route('a', other), route('b', 'low')]);

      assert.equal(result.routeId, 'b');
      assert.match(result.message, /fewer reported concerns/);
      assert.match(result.message, /not guarantee/);
    }
  });

  test('suggests nothing otherwise, and says why', () => {
    const cases = [
      ['low', 'low', /both/i],
      ['high', 'high', /both/i],
      ['unknown', 'unknown', /not enough/i],
      ['high', 'unknown', /not enough/i],
    ];

    for (const [a, b, why] of cases) {
      const result = suggestRoute([route('a', a), route('b', b)]);
      assert.equal(result.routeId, null, `${a} and ${b}`);
      assert.match(result.message, why);
    }
  });
});

describe('GET /api/routes/compare', () => {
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

  const compare = (query) => request('GET', `/api/routes/compare?${query}`);

  test('returns both routes in the order asked, with counts', async () => {
    const res = await compare(`a=${R.lalbagh}&b=${R.cubbon}&time=day`);

    assert.equal(res.status, 200);
    const [first, second] = res.body.data.routes;
    assert.deepEqual([first._id, second._id], [R.lalbagh, R.cubbon]);
    assert.equal(first.risk.outdatedCount, 1);
    assert.equal(second.risk.activeCount, 1);
    assert.equal(res.body.data.suggestion.routeId, R.lalbagh);
  });

  test('recalculates for night', async () => {
    const query = `a=${R.sankey}&b=${R.cubbon}`;

    const day = (await compare(`${query}&time=day`)).body.data;
    const night = (await compare(`${query}&time=night`)).body.data;

    assert.equal(day.suggestion.routeId, R.sankey);
    assert.equal(night.suggestion.routeId, null);
    assert.equal(night.routes[0].risk.level, 'high');
  });

  test('refuses the same route twice and bad IDs', async () => {
    assert.equal((await compare(`a=${R.cubbon}&b=${R.cubbon}`)).status, 400);
    assert.equal((await compare(`a=${R.cubbon}`)).status, 400);
    assert.equal((await compare(`a=abc&b=${R.cubbon}`)).status, 400);
    assert.equal((await compare(`a=${DEMO_IDS.users.aarav}&b=${R.cubbon}`)).status, 404);
  });
});
