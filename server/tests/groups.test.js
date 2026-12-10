// Safety groups: who can see and change them.
import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Group from '../models/Group.js';
import User from '../models/User.js';
import { seedDatabase, DEMO_IDS } from '../seedData.js';
import {
  connectTestDatabase,
  clearDatabase,
  startServer,
  stopServer,
  request,
} from './helpers.js';

const { users: U, group: G } = DEMO_IDS;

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

const read = (id, userId = U.aarav) => request('GET', `/api/groups/${id}`, { userId });
const create = (body, userId = U.aarav) => request('POST', '/api/groups', { userId, body });
const edit = (body, userId = U.aarav, id = G) =>
  request('PATCH', `/api/groups/${id}`, { userId, body });

const groupOf = async (userId) => {
  const { groupId } = await User.findById(userId);
  return groupId ? String(groupId) : null;
};
const memberIds = (res) => res.body.data.members.map((member) => member._id).sort();
const outsider = () =>
  User.create({ name: 'Outside Demo', avatar: 'OD', preferredActivity: 'running' });
const removeSeededGroup = async () => {
  await Group.deleteMany({});
  await User.updateMany({}, { groupId: null });
};

describe('reading a group', () => {
  test('shows members their group', async () => {
    const res = await read(G, U.meera);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.name, 'Demo Sunrise Crew');
    assert.equal(res.body.data.createdBy, U.aarav);
    assert.deepEqual(memberIds(res), [U.aarav, U.meera, U.kabir].sort());
    assert.deepEqual(Object.keys(res.body.data.members[0]).sort(), ['_id', 'avatar', 'name']);
  });

  test('refuses people outside it and bad IDs', async () => {
    const other = await outsider();

    assert.equal((await read(G, other._id)).status, 403);
    assert.equal((await read('abc')).status, 400);
    assert.equal((await read(U.aarav)).status, 404);
    assert.equal((await read(G, null)).status, 401);
  });
});

describe('creating a group', () => {
  beforeEach(removeSeededGroup);

  test('includes the creator and records the group on each member', async () => {
    const res = await create({ name: '  New Crew  ', memberIds: [U.meera, U.meera] });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.name, 'New Crew');
    assert.equal(res.body.data.createdBy, U.aarav);
    assert.deepEqual(memberIds(res), [U.aarav, U.meera].sort());
    assert.equal(await groupOf(U.aarav), res.body.data._id);
    assert.equal(await groupOf(U.meera), res.body.data._id);
    assert.equal(await groupOf(U.kabir), null);
  });

  test('refuses when someone already belongs to a group', async () => {
    await create({ name: 'First', memberIds: [U.meera] });

    assert.equal((await create({ name: 'Mine', memberIds: [] })).status, 409);
    assert.equal((await create({ name: 'Theirs', memberIds: [U.meera] }, U.kabir)).status, 409);
    assert.equal(await Group.countDocuments(), 1);
    assert.equal(await groupOf(U.kabir), null);
  });

  test('checks the name and the member list', async () => {
    const cases = [
      [{ memberIds: [] }, 'name'],
      [{ name: '   ', memberIds: [] }, 'name'],
      [{ name: 'a'.repeat(61), memberIds: [] }, 'name'],
      [{ name: 5, memberIds: [] }, 'name'],
      [{ name: 'Ok', memberIds: U.meera }, 'memberIds'],
      [{ name: 'Ok', memberIds: ['abc'] }, 'memberIds'],
      [{ name: 'Ok', memberIds: [G] }, 'memberIds'],
    ];

    for (const [body, field] of cases) {
      const res = await create(body);
      assert.equal(res.status, 400, JSON.stringify(body));
      assert.ok(res.body.error.fields[field], JSON.stringify(res.body.error));
    }
    assert.equal(await Group.countDocuments(), 0);
  });
});

describe('changing a group', () => {
  test('is allowed for the creator only', async () => {
    assert.equal((await edit({ name: 'Taken over' }, U.meera)).status, 403);
    assert.equal((await Group.findById(G)).name, 'Demo Sunrise Crew');
  });

  test('renames without touching members', async () => {
    const res = await edit({ name: 'Evening Crew' });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.name, 'Evening Crew');
    assert.equal(res.body.data.members.length, 3);
  });

  test('removing and adding members updates their group, and the creator stays', async () => {
    const removed = await edit({ memberIds: [U.meera] });

    assert.equal(removed.status, 200);
    assert.deepEqual(memberIds(removed), [U.aarav, U.meera].sort());
    assert.equal(await groupOf(U.kabir), null);
    assert.equal(await groupOf(U.aarav), G);

    const added = await edit({ memberIds: [U.meera, U.kabir] });

    assert.deepEqual(memberIds(added), [U.aarav, U.meera, U.kabir].sort());
    assert.equal(await groupOf(U.kabir), G);
  });

  test('cannot take someone from another group', async () => {
    const other = await outsider();
    const theirs = await Group.create({
      name: 'Other',
      createdBy: other._id,
      memberIds: [other._id],
    });
    await User.updateOne({ _id: other._id }, { groupId: theirs._id });

    const res = await edit({ memberIds: [String(other._id)] });

    assert.equal(res.status, 409);
    assert.equal((await Group.findById(G)).memberIds.length, 3);
    assert.equal(await groupOf(U.meera), G);
  });

  test('rejects bad input', async () => {
    assert.equal((await edit({ name: '' })).status, 400);
    assert.equal((await edit({ memberIds: ['abc'] })).status, 400);
    assert.equal((await edit({})).status, 400);
    assert.equal((await edit({ name: 'x' }, U.aarav, 'abc')).status, 400);
    assert.equal((await edit({ name: 'x' }, U.aarav, U.aarav)).status, 404);
  });
});
