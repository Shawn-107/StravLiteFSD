// Rules enforced by the database models themselves.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Route from '../models/Route.js';
import Check from '../models/Check.js';
import Alert from '../models/Alert.js';
import Incident from '../models/Incident.js';
import { connectTestDatabase, clearDatabase } from './helpers.js';

const id = () => new mongoose.Types.ObjectId();

before(async () => {
  await connectTestDatabase();
  await clearDatabase();
});

after(async () => {
  await mongoose.disconnect();
});

test('an emergency contact needs a phone number or an email', async () => {
  const user = (contact) =>
    new User({
      name: 'U',
      avatar: 'U',
      preferredActivity: 'running',
      emergencyContacts: [{ name: 'C', relationship: 'Friend', ...contact }],
    });

  await assert.rejects(user({}).validate(), /phone number or an email/);
  await assert.rejects(user({ email: 'not-an-email' }).validate(), /email/);
  await assert.rejects(user({ phone: 'call me' }).validate(), /phone/);
  await user({ phone: '+91 00000 00000' }).validate();
  await user({ email: 'demo@example.com' }).validate();
});

test('a route needs at least two valid points', async () => {
  const route = (coordinates) =>
    new Route({
      name: 'R',
      location: 'Bengaluru',
      activityType: 'running',
      distanceKm: 1,
      geometry: { type: 'LineString', coordinates },
    });

  await assert.rejects(route([[77.5, 12.9]]).validate(), /two points/);
  await assert.rejects(route([[77.5, 12.9], [77.5, 95]]).validate(), /two points/);
  await route([[77.5, 12.9], [77.6, 12.9]]).validate();
});

test('a check belongs to either a report or a route, matching its type', async () => {
  const check = (fields) => new Check({ userId: id(), ...fields });

  await check({ checkType: 'still_there', reportId: id() }).validate();
  await check({ checkType: 'cleared', reportId: id() }).validate();
  await check({ checkType: 'no_problems', routeId: id() }).validate();

  await assert.rejects(check({ checkType: 'cleared' }).validate());
  await assert.rejects(check({ checkType: 'cleared', routeId: id() }).validate());
  await assert.rejects(check({ checkType: 'no_problems', reportId: id() }).validate());
  await assert.rejects(check({ checkType: 'cleared', reportId: id(), routeId: id() }).validate());
});

test('an incident is always marked as a simulation', async () => {
  const incident = await Incident.create({
    userId: id(),
    location: { type: 'Point', coordinates: [77.5, 12.9] },
    countdownEndsAt: new Date(Date.now() + 30000),
    isSimulated: false,
  });

  assert.equal(incident.isSimulated, true);
  assert.equal(incident.status, 'pending');
});

test('the same person cannot get two alerts for one hazard', async () => {
  const alert = {
    recipientId: id(),
    type: 'hazard',
    title: 'New hazard',
    message: 'Near a saved route',
    reportId: id(),
  };
  await Alert.create(alert);

  await assert.rejects(Alert.create(alert), { code: 11000 });
});

test('the same person cannot get two alerts for one incident', async () => {
  const alert = {
    recipientId: id(),
    type: 'emergency',
    title: 'Simulated SOS',
    message: 'Demo only',
    incidentId: id(),
  };
  await Alert.create(alert);

  await assert.rejects(Alert.create(alert), { code: 11000 });
});
