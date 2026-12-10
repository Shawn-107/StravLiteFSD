// Hazard report Create, Read, Update and Delete.
import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Report from '../models/Report.js';
import Check from '../models/Check.js';
import Alert from '../models/Alert.js';
import {
  TEST_URI,
  connectTestDatabase,
  clearDatabase,
  startServer,
  stopServer,
  request,
} from './helpers.js';

let owner;
let other;

const validReport = () => ({
  hazardType: 'flooding',
  description: 'Water across the path',
  location: { type: 'Point', coordinates: [77.5929, 12.9763] },
  personallyObserved: true,
});

async function createReport(body = validReport(), userId = owner._id) {
  const res = await request('POST', '/api/reports', { body, userId });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.data;
}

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
  owner = await User.create({ name: 'Owner', avatar: 'OW', preferredActivity: 'running' });
  other = await User.create({ name: 'Other', avatar: 'OT', preferredActivity: 'cycling' });
});

describe('create', () => {
  test('saves the report in MongoDB', async () => {
    const created = await createReport();

    const saved = await Report.findById(created._id);
    assert.equal(saved.hazardType, 'flooding');
    assert.equal(saved.description, 'Water across the path');
    assert.deepEqual([...saved.location.coordinates], [77.5929, 12.9763]);
    assert.equal(String(saved.createdBy), String(owner._id));
    assert.equal(saved.isDemo, false);
    assert.ok(saved.validityStartedAt instanceof Date);
  });

  test('takes the author from the demo user header, never from the body', async () => {
    const created = await createReport({
      ...validReport(),
      createdBy: String(other._id),
      isDemo: true,
      validityStartedAt: '2000-01-01T00:00:00.000Z',
    });

    const saved = await Report.findById(created._id);
    assert.equal(String(saved.createdBy), String(owner._id));
    assert.equal(saved.isDemo, false);
    assert.ok(saved.validityStartedAt.getFullYear() > 2000);
  });

  test('allows an empty description', async () => {
    const body = validReport();
    delete body.description;

    const created = await createReport(body);

    assert.equal(created.description, '');
  });

  const invalidBodies = {
    'a missing hazard type': [{ hazardType: undefined }, 'hazardType'],
    'the removed "other" category': [{ hazardType: 'other' }, 'hazardType'],
    'a missing location': [{ location: undefined }, 'location'],
    'only one coordinate': [{ location: { type: 'Point', coordinates: [77.5] } }, 'location'],
    'latitude above 90': [{ location: { type: 'Point', coordinates: [77.5, 91] } }, 'location'],
    'longitude below -180': [{ location: { type: 'Point', coordinates: [-181, 12.9] } }, 'location'],
    'text coordinates': [{ location: { type: 'Point', coordinates: ['77.5', '12.9'] } }, 'location'],
    'empty coordinates': [{ location: { type: 'Point', coordinates: [null, null] } }, 'location'],
    'a shape that is not a Point': [
      { location: { type: 'LineString', coordinates: [77.5, 12.9] } },
      'location',
    ],
    'a description over 300 characters': [{ description: 'a'.repeat(301) }, 'description'],
    'a description that is not text': [{ description: { text: 'hi' } }, 'description'],
    'no personal observation': [{ personallyObserved: false }, 'personallyObserved'],
  };

  for (const [name, [change, field]] of Object.entries(invalidBodies)) {
    test(`rejects ${name}`, async () => {
      const res = await request('POST', '/api/reports', {
        body: { ...validReport(), ...change },
        userId: owner._id,
      });

      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
      assert.ok(res.body.error.fields[field], `expected a message for ${field}`);
      assert.equal(await Report.countDocuments(), 0);
    });
  }

  test('needs a demo user', async () => {
    for (const userId of [undefined, 'not-an-id', new mongoose.Types.ObjectId()]) {
      const res = await request('POST', '/api/reports', { body: validReport(), userId });
      assert.equal(res.status, 401);
    }
    assert.equal(await Report.countDocuments(), 0);
  });
});

describe('read', () => {
  test('lists newest first with the author name', async () => {
    await createReport();
    await createReport({ ...validReport(), hazardType: 'construction' }, other._id);

    const res = await request('GET', '/api/reports');

    assert.equal(res.status, 200);
    assert.deepEqual(
      res.body.data.map((report) => report.hazardType),
      ['construction', 'flooding']
    );
    assert.equal(res.body.data[0].createdBy.name, 'Other');
  });

  test('filters by user and by report ID', async () => {
    const mine = await createReport();
    await createReport(validReport(), other._id);

    const byUser = await request('GET', `/api/reports?userId=${owner._id}`);
    const byId = await request('GET', `/api/reports?reportId=${mine._id}`);

    assert.deepEqual(byUser.body.data.map((report) => report._id), [mine._id]);
    assert.deepEqual(byId.body.data.map((report) => report._id), [mine._id]);
  });

  test('returns an empty list when there are no reports', async () => {
    const res = await request('GET', '/api/reports');

    assert.deepEqual(res.body, { success: true, data: [] });
  });

  test('rejects an invalid ID in the query', async () => {
    for (const query of ['userId=abc', 'reportId=123', `userId=${owner._id}&userId=${other._id}`]) {
      const res = await request('GET', `/api/reports?${query}`);
      assert.equal(res.status, 400, query);
    }
  });

  test('data is still there after reconnecting to the database', async () => {
    const created = await createReport();

    await mongoose.disconnect();
    await mongoose.connect(TEST_URI);
    const res = await request('GET', `/api/reports?reportId=${created._id}`);

    assert.equal(res.body.data.length, 1);
  });
});

describe('update', () => {
  const longAgo = new Date('2026-01-01T00:00:00.000Z');

  // A report with an older start time and one check from another user.
  async function reportWithCheck() {
    const created = await createReport();
    await Report.updateOne({ _id: created._id }, { validityStartedAt: longAgo });
    const check = await Check.create({
      userId: other._id,
      reportId: created._id,
      checkType: 'still_there',
    });
    return { id: created._id, checkId: check._id };
  }

  const patch = (id, body, userId = owner._id) =>
    request('PATCH', `/api/reports/${id}`, { body, userId });

  test('changing only the description keeps checks and validity period', async () => {
    const { id, checkId } = await reportWithCheck();

    const res = await patch(id, { description: 'Deeper now' });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.description, 'Deeper now');
    assert.equal(res.body.data.validityStartedAt, longAgo.toISOString());
    assert.equal((await Check.findById(checkId)).invalidated, false);
  });

  test('sending the same type and location again does not reset anything', async () => {
    const { id, checkId } = await reportWithCheck();

    const res = await patch(id, {
      hazardType: 'flooding',
      location: validReport().location,
      description: 'Same place',
    });

    assert.equal(res.body.data.validityStartedAt, longAgo.toISOString());
    assert.equal((await Check.findById(checkId)).invalidated, false);
  });

  const resettingChanges = {
    'hazard type': { hazardType: 'damaged_road' },
    location: { location: { type: 'Point', coordinates: [77.6, 12.98] } },
  };

  for (const [name, change] of Object.entries(resettingChanges)) {
    test(`changing the ${name} invalidates checks and restarts validity`, async () => {
      const { id, checkId } = await reportWithCheck();

      const res = await patch(id, change);

      assert.equal(res.status, 200);
      assert.ok(new Date(res.body.data.validityStartedAt) > longAgo);
      // The check is kept as history but no longer counts.
      assert.equal((await Check.findById(checkId)).invalidated, true);
    });
  }

  test('only the author can edit', async () => {
    const created = await createReport();

    const res = await patch(created._id, { description: 'Hijacked' }, other._id);

    assert.equal(res.status, 403);
    assert.equal((await Report.findById(created._id)).description, 'Water across the path');
  });

  test('cannot change the author', async () => {
    const created = await createReport();

    await patch(created._id, { description: 'Edit', createdBy: String(other._id) });

    assert.equal(String((await Report.findById(created._id)).createdBy), String(owner._id));
  });

  test('rejects invalid values and leaves the report unchanged', async () => {
    const created = await createReport();

    for (const body of [
      { hazardType: 'other' },
      { location: { type: 'Point', coordinates: [500, 0] } },
      { description: 'a'.repeat(301) },
      {},
    ]) {
      const res = await patch(created._id, body);
      assert.equal(res.status, 400, JSON.stringify(body));
    }

    const saved = await Report.findById(created._id);
    assert.equal(saved.hazardType, 'flooding');
    assert.equal(saved.description, 'Water across the path');
  });

  test('returns 400 for a bad ID and 404 for a missing report', async () => {
    assert.equal((await patch('abc', { description: 'x' })).status, 400);
    assert.equal((await patch(new mongoose.Types.ObjectId(), { description: 'x' })).status, 404);
  });
});

describe('delete', () => {
  const remove = (id, userId = owner._id) => request('DELETE', `/api/reports/${id}`, { userId });

  test('removes the report with its checks and alerts', async () => {
    const created = await createReport();
    const kept = await createReport();
    for (const reportId of [created._id, kept._id]) {
      await Check.create({ userId: other._id, reportId, checkType: 'cleared' });
      await Alert.create({
        recipientId: other._id,
        type: 'hazard',
        title: 'New hazard',
        message: 'Near a saved route',
        reportId,
      });
    }

    const res = await remove(created._id);

    assert.equal(res.status, 200);
    assert.equal(await Report.countDocuments(), 1);
    assert.equal(await Check.countDocuments({ reportId: created._id }), 0);
    assert.equal(await Alert.countDocuments({ reportId: created._id }), 0);
    assert.equal(await Check.countDocuments({ reportId: kept._id }), 1);
    assert.equal(await Alert.countDocuments({ reportId: kept._id }), 1);
  });

  test('only the author can delete', async () => {
    const created = await createReport();

    const res = await remove(created._id, other._id);

    assert.equal(res.status, 403);
    assert.equal(await Report.countDocuments(), 1);
  });

  test('returns 404 when the report was already deleted', async () => {
    const created = await createReport();
    await remove(created._id);

    assert.equal((await remove(created._id)).status, 404);
  });
});
