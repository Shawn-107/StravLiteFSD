// The active demo user: profile, saved routes and emergency contacts.
import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { seedDatabase, DEMO_IDS } from '../seedData.js';
import {
  TEST_URI,
  connectTestDatabase,
  clearDatabase,
  startServer,
  stopServer,
  request,
} from './helpers.js';

const { users: U, routes: R } = DEMO_IDS;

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

const me = async (userId = U.aarav, query = '') =>
  (await request('GET', `/api/users/me${query}`, { userId })).body.data;

describe('profile', () => {
  test('returns saved routes with risk, contacts and counts from the database', async () => {
    const profile = await me();

    assert.equal(profile.name, 'Aarav Demo');
    assert.equal(profile.preferredActivity, 'running');
    assert.deepEqual(profile.counts, { savedRoutes: 2, reports: 3 });
    assert.deepEqual(
      profile.savedRoutes.map((route) => route.name),
      ['Cubbon Park Loop', 'Ulsoor Lake Circuit']
    );
    assert.equal(profile.savedRoutes[0].risk.level, 'high');
    assert.equal(profile.savedRoutes[0].latestHazard.hazardType, 'flooding');
    assert.equal(profile.savedRoutes[0].hazards, undefined);
    assert.equal(profile.emergencyContacts.length, 2);
  });

  test('uses the chosen time of day', async () => {
    const day = await me(U.meera, '?time=day');
    const night = await me(U.meera, '?time=night');
    const sankey = (profile) => profile.savedRoutes.find((route) => route._id === R.sankey);

    assert.equal(sankey(day).risk.level, 'low');
    assert.equal(sankey(night).risk.level, 'high');
  });

  test('needs a demo user', async () => {
    assert.equal((await request('GET', '/api/users/me')).status, 401);
  });
});

describe('saved routes', () => {
  const save = (routeId, userId = U.aarav) =>
    request('PUT', `/api/users/me/saved-routes/${routeId}`, { userId });
  const unsave = (routeId, userId = U.aarav) =>
    request('DELETE', `/api/users/me/saved-routes/${routeId}`, { userId });
  const savedBy = async (id) => (await User.findById(id)).savedRoutes.map(String);

  test('saving twice stores the route once', async () => {
    await save(R.sankey);
    const res = await save(R.sankey);

    assert.equal(res.status, 200);
    assert.equal((await savedBy(U.aarav)).filter((id) => id === R.sankey).length, 1);
  });

  test('removing changes only the current user', async () => {
    const res = await unsave(R.cubbon);

    assert.equal(res.status, 200);
    assert.ok(!(await savedBy(U.aarav)).includes(R.cubbon));
    assert.ok((await savedBy(U.meera)).includes(R.cubbon));
  });

  test('rejects bad or missing routes', async () => {
    assert.equal((await save('abc')).status, 400);
    assert.equal((await save(U.aarav)).status, 404);
    assert.equal((await unsave('abc')).status, 400);
  });
});

describe('emergency contacts', () => {
  const add = (body, userId = U.aarav) =>
    request('POST', '/api/users/me/contacts', { userId, body });
  const edit = (id, body, userId = U.aarav) =>
    request('PATCH', `/api/users/me/contacts/${id}`, { userId, body });
  const remove = (id, userId = U.aarav) =>
    request('DELETE', `/api/users/me/contacts/${id}`, { userId });

  const friend = { name: 'New Demo', relationship: 'Friend', phone: '+91 00000 00009' };

  test('create, read, update and delete, kept after reconnecting', async () => {
    const created = await add(friend);
    assert.equal(created.status, 201);
    const id = created.body.data.at(-1)._id;
    assert.equal(created.body.data.at(-1).name, 'New Demo');

    await mongoose.disconnect();
    await mongoose.connect(TEST_URI);
    assert.equal((await me()).emergencyContacts.length, 3);

    const updated = await edit(id, { relationship: 'Coach' });
    assert.equal(updated.status, 200);
    const contact = (await me()).emergencyContacts.find((item) => item._id === id);
    assert.equal(contact.relationship, 'Coach');
    assert.equal(contact.name, 'New Demo');

    assert.equal((await remove(id)).status, 200);
    assert.equal((await me()).emergencyContacts.length, 2);
  });

  test('a phone number can be swapped for an email', async () => {
    const id = (await add(friend)).body.data.at(-1)._id;

    const res = await edit(id, { phone: '', email: 'new.demo@example.com' });

    assert.equal(res.status, 200);
    assert.equal((await me()).emergencyContacts.at(-1).email, 'new.demo@example.com');
  });

  const invalid = {
    'no name': [{ name: '  ' }, 'name'],
    'no relationship': [{ relationship: '' }, 'relationship'],
    'neither phone nor email': [{ phone: '' }, 'phone'],
    'a bad phone number': [{ phone: 'call me' }, 'phone'],
    'a bad email': [{ email: 'nope' }, 'email'],
    'a name that is not text': [{ name: { $gt: '' } }, 'name'],
    'a name that is too long': [{ name: 'a'.repeat(61) }, 'name'],
  };

  for (const [label, [change, field]] of Object.entries(invalid)) {
    test(`rejects ${label}`, async () => {
      const res = await add({ ...friend, ...change });

      assert.equal(res.status, 400);
      assert.ok(res.body.error.fields[field], JSON.stringify(res.body.error));
      assert.equal((await me()).emergencyContacts.length, 2);
    });
  }

  test('an invalid edit changes nothing', async () => {
    const [first] = (await me()).emergencyContacts;

    const res = await edit(first._id, { phone: '', email: '' });

    assert.equal(res.status, 400);
    assert.equal((await me()).emergencyContacts[0].phone, first.phone);
  });

  test("cannot reach another user's contact", async () => {
    const [first] = (await me()).emergencyContacts;

    assert.equal((await edit(first._id, { name: 'X' }, U.meera)).status, 404);
    assert.equal((await remove(first._id, U.meera)).status, 404);
    assert.equal((await me()).emergencyContacts.length, 2);
  });

  test('returns 400 for a bad contact ID', async () => {
    assert.equal((await edit('abc', { name: 'X' })).status, 400);
    assert.equal((await remove('abc')).status, 400);
  });
});
