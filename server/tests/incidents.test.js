// The simulated crash flow: countdown, cancel, and simulated SOS.
import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Incident from '../models/Incident.js';
import Alert from '../models/Alert.js';
import Group from '../models/Group.js';
import User from '../models/User.js';
import Route from '../models/Route.js';
import { seedDatabase, DEMO_IDS } from '../seedData.js';
import {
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

const trigger = (body = {}, userId = U.aarav) =>
  request('POST', '/api/incidents', { userId, body });
const change = (id, status, userId = U.aarav) =>
  request('PATCH', `/api/incidents/${id}`, { userId, body: { status } });
const read = (id, userId = U.aarav) => request('GET', `/api/incidents/${id}`, { userId });

// Moves the deadline instead of waiting 30 seconds.
const endCountdown = (id, msAgo = 100) =>
  Incident.updateOne({ _id: id }, { countdownEndsAt: new Date(Date.now() - msAgo) });

const newIncident = async (body, userId) => (await trigger(body, userId)).body.data;
const emergencyAlerts = () => Alert.find({ type: 'emergency' });

describe('starting a simulated crash', () => {
  test('creates a pending incident with a 30 second countdown', async () => {
    const res = await trigger({ routeId: R.cubbon });

    assert.equal(res.status, 201);
    const incident = res.body.data;
    assert.equal(incident.status, 'pending');
    assert.equal(incident.userId, U.aarav);
    assert.equal(incident.routeId, R.cubbon);
    assert.equal(incident.isSimulated, true);
    assert.equal(
      new Date(incident.countdownEndsAt) - new Date(incident.triggeredAt),
      30000
    );
    assert.ok(incident.remainingMs > 25000 && incident.remainingMs <= 30000);
    assert.deepEqual(incident.contactRecipients, []);
    assert.deepEqual(incident.groupRecipients, []);
    assert.equal(incident.cancelledAt, null);
    assert.equal(incident.simulatedSentAt, null);
    assert.equal(await emergencyAlerts().countDocuments(), 0);
  });

  test('uses the given location, else the route start, else a sample point', async () => {
    const given = { type: 'Point', coordinates: [77.6, 12.9] };
    const withGiven = await newIncident({ routeId: R.cubbon, location: given });
    const withRoute = await newIncident({ routeId: R.cubbon }, U.meera);
    const withNothing = await newIncident({}, U.kabir);
    const start = (await Route.findById(R.cubbon).lean()).geometry.coordinates[0];

    assert.deepEqual(withGiven.location.coordinates, [77.6, 12.9]);
    assert.deepEqual(withRoute.location.coordinates, [...start]);
    assert.deepEqual(withNothing.location.coordinates, [77.5929, 12.9763]);
    assert.equal(withNothing.routeId, null);
  });

  test('a repeated press returns the running countdown', async () => {
    const first = await trigger();
    const second = await trigger();

    assert.equal(second.status, 200);
    assert.equal(second.body.data._id, first.body.data._id);
    assert.equal(await Incident.countDocuments(), 1);
  });

  test('a new one starts after the old countdown has ended', async () => {
    const first = await newIncident();
    await endCountdown(first._id);

    const second = await trigger();

    assert.equal(second.status, 201);
    assert.notEqual(second.body.data._id, first._id);
  });

  test('cannot be marked as real', async () => {
    const incident = await newIncident({ isSimulated: false, status: 'sos_sent' });

    assert.equal(incident.isSimulated, true);
    assert.equal(incident.status, 'pending');
  });

  test('rejects bad input', async () => {
    assert.equal((await trigger({ routeId: 'abc' })).status, 400);
    assert.equal((await trigger({ routeId: U.aarav })).status, 404);
    const bad = await trigger({ location: { type: 'Point', coordinates: [200, 12] } });
    assert.equal(bad.status, 400);
    assert.ok(bad.body.error.fields.location);
    assert.equal((await trigger({}, null)).status, 401);
    assert.equal(await Incident.countDocuments(), 0);
  });
});

describe('reading an incident', () => {
  test('only the owner can read or change it', async () => {
    const { _id } = await newIncident();

    assert.equal((await read(_id)).status, 200);
    assert.equal((await read(_id, U.meera)).status, 403);
    assert.equal((await change(_id, 'cancelled', U.meera)).status, 403);
    assert.equal((await Incident.findById(_id)).status, 'pending');
  });

  test('never reports negative time left', async () => {
    const { _id } = await newIncident();
    await endCountdown(_id, 60000);

    assert.equal((await read(_id)).body.data.remainingMs, 0);
  });

  test('returns 400, 404 and 401 where expected', async () => {
    assert.equal((await read('abc')).status, 400);
    assert.equal((await read(U.aarav)).status, 404);
    assert.equal((await read(U.aarav, null)).status, 401);
  });
});

describe('"I am OK"', () => {
  test('cancels the incident and sends no alerts', async () => {
    const { _id } = await newIncident();

    const res = await change(_id, 'cancelled');

    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'cancelled');
    assert.ok(res.body.data.cancelledAt);
    assert.equal(await emergencyAlerts().countDocuments(), 0);
  });

  test('can be repeated, but cannot turn into an SOS', async () => {
    const { _id } = await newIncident();
    await change(_id, 'cancelled');

    assert.equal((await change(_id, 'cancelled')).status, 200);
    await endCountdown(_id);
    assert.equal((await change(_id, 'sos_sent')).status, 409);
    assert.equal(await emergencyAlerts().countDocuments(), 0);
  });

  test('is accepted just after the deadline but not later', async () => {
    const early = await newIncident();
    await endCountdown(early._id, 500);
    assert.equal((await change(early._id, 'cancelled')).status, 200);

    const late = await newIncident({}, U.meera);
    await endCountdown(late._id, 5000);
    assert.equal((await change(late._id, 'cancelled', U.meera)).status, 409);
    assert.equal((await Incident.findById(late._id)).status, 'pending');
  });
});

describe('simulated SOS', () => {
  async function sent(userId = U.aarav, body = {}) {
    const { _id } = await newIncident(body, userId);
    await endCountdown(_id);
    return change(_id, 'sos_sent', userId);
  }

  test('cannot be sent before the countdown ends', async () => {
    const { _id } = await newIncident();

    const res = await change(_id, 'sos_sent');

    assert.equal(res.status, 409);
    assert.equal((await Incident.findById(_id)).status, 'pending');
    assert.equal(await emergencyAlerts().countDocuments(), 0);
  });

  test('records contacts and alerts the other group members', async () => {
    const res = await sent(U.aarav, { routeId: R.cubbon });

    assert.equal(res.status, 200);
    const incident = res.body.data;
    assert.equal(incident.status, 'sos_sent');
    assert.ok(incident.simulatedSentAt);
    assert.deepEqual(
      incident.contactRecipients.map((contact) => contact.name),
      ['Priya Demo', 'Rohan Demo']
    );
    assert.deepEqual(
      incident.groupRecipients.map((member) => member.name).sort(),
      ['Kabir Demo', 'Meera Demo']
    );

    const alerts = await emergencyAlerts();
    assert.deepEqual(
      alerts.map((alert) => String(alert.recipientId)).sort(),
      [U.meera, U.kabir].sort()
    );
    const [alert] = alerts;
    assert.equal(alert.title, 'SIMULATED SOS from Aarav Demo');
    assert.match(alert.message, /demo/i);
    assert.match(alert.message, /no real message/i);
    const [longitude, latitude] = incident.location.coordinates;
    assert.ok(alert.message.includes(String(latitude)));
    assert.ok(alert.message.includes(String(longitude)));
    assert.deepEqual(alert.routeIds.map(String), [R.cubbon]);
    assert.equal(String(alert.incidentId), incident._id);
    assert.equal(alert.isRead, false);
  });

  test('the group member sees it in their notifications', async () => {
    await sent();

    const res = await request('GET', '/api/alerts', { userId: U.meera });

    assert.ok(res.body.data.some((alert) => alert.type === 'emergency'));
  });

  test('retries create no duplicate alerts and it cannot be cancelled', async () => {
    const { _id } = (await sent()).body.data;

    const again = await change(_id, 'sos_sent');

    assert.equal(again.status, 200);
    assert.equal(again.body.data.status, 'sos_sent');
    assert.equal((await change(_id, 'cancelled')).status, 409);
    assert.equal(await emergencyAlerts().countDocuments(), 2);
  });

  test('two sends at once still make one alert each', async () => {
    const { _id } = await newIncident();
    await endCountdown(_id);

    const results = await Promise.all([change(_id, 'sos_sent'), change(_id, 'sos_sent')]);

    assert.deepEqual(results.map((res) => res.status), [200, 200]);
    assert.equal(await emergencyAlerts().countDocuments(), 2);
  });

  test('cancel and send at the same moment: only one wins', async () => {
    for (let round = 0; round < 5; round++) {
      await Incident.deleteMany({});
      await Alert.deleteMany({ type: 'emergency' });
      const { _id } = await newIncident();
      // Just past the deadline, so both requests are within the rules.
      await endCountdown(_id, 200);

      const results = await Promise.all([change(_id, 'cancelled'), change(_id, 'sos_sent')]);

      assert.deepEqual(results.map((res) => res.status).sort(), [200, 409]);
      const saved = await Incident.findById(_id);
      const expected = saved.status === 'sos_sent' ? 2 : 0;
      assert.equal(await emergencyAlerts().countDocuments(), expected, saved.status);
    }
  });

  test('keeps the contacts as they were when it was sent', async () => {
    const { _id } = (await sent()).body.data;
    await User.updateOne({ _id: U.aarav }, { emergencyContacts: [] });

    assert.equal((await read(_id)).body.data.contactRecipients.length, 2);
  });

  test('alerts nobody when the user has no group', async () => {
    await User.updateOne({ _id: U.aarav }, { groupId: null });

    const res = await sent();

    assert.deepEqual(res.body.data.groupRecipients, []);
    assert.equal(await emergencyAlerts().countDocuments(), 0);
  });

  test('alerts nobody when the group does not really contain the user', async () => {
    await Group.updateOne({ _id: DEMO_IDS.group }, { $pull: { memberIds: U.aarav } });

    const res = await sent();

    assert.deepEqual(res.body.data.groupRecipients, []);
    assert.equal(await emergencyAlerts().countDocuments(), 0);
  });

  test('rejects an unknown status', async () => {
    const { _id } = await newIncident();

    assert.equal((await change(_id, 'pending')).status, 400);
    assert.equal((await change(_id, 'real_sos')).status, 400);
  });
});
