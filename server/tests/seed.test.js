// The demo data: repeatable, geographically sensible and clearly marked.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { length, lineString, point, pointToLineDistance } from '@turf/turf';
import User from '../models/User.js';
import Route from '../models/Route.js';
import Report from '../models/Report.js';
import Check from '../models/Check.js';
import Alert from '../models/Alert.js';
import Group from '../models/Group.js';
import { seedDatabase, DEMO_IDS } from '../seedData.js';
import { connectTestDatabase, clearDatabase } from './helpers.js';

const counts = async () => ({
  users: await User.countDocuments(),
  routes: await Route.countDocuments(),
  reports: await Report.countDocuments(),
  checks: await Check.countDocuments(),
  alerts: await Alert.countDocuments(),
  groups: await Group.countDocuments(),
});

const hoursAgo = (date) => (Date.now() - date.getTime()) / 3600000;

before(async () => {
  await connectTestDatabase();
  await clearDatabase();
  await seedDatabase();
});

after(async () => {
  await mongoose.disconnect();
});

test('creates 3 users, 6 routes, 6 reports and 1 group', async () => {
  const result = await counts();

  assert.equal(result.users, 3);
  assert.equal(result.routes, 6);
  assert.equal(result.reports, 6);
  assert.equal(result.groups, 1);
  assert.ok(result.checks > 0);
  assert.ok(result.alerts > 0);
});

test('running it again adds nothing and keeps your own changes', async () => {
  const before = await counts();
  const user = await User.findById(DEMO_IDS.users.aarav);
  user.emergencyContacts.push({ name: 'Added By Me', relationship: 'Friend', email: 'me@example.com' });
  await user.save();

  await seedDatabase();

  assert.deepEqual(await counts(), before);
  const after = await User.findById(DEMO_IDS.users.aarav);
  assert.ok(after.emergencyContacts.some((contact) => contact.name === 'Added By Me'));
});

test('reset restores the original demo data', async () => {
  await Report.create({
    createdBy: DEMO_IDS.users.aarav,
    hazardType: 'flooding',
    location: { type: 'Point', coordinates: [77.5, 12.9] },
  });

  await seedDatabase({ reset: true });

  assert.equal(await Report.countDocuments(), 6);
});

test('keeps the intended ages, so each demo status stays reproducible', async () => {
  const age = async (name) =>
    hoursAgo((await Report.findById(DEMO_IDS.reports[name])).validityStartedAt);

  // Flooding lasts 24 hours and construction 7 days.
  assert.ok((await age('cubbonFlooding')) < 24);
  assert.ok((await age('lalbaghConstruction')) > 7 * 24);
});

test('every report and alert recipient is demo data', async () => {
  assert.equal(await Report.countDocuments({ isDemo: false }), 0);
  for (const user of await User.find()) {
    assert.match(user.name, /Demo/);
  }
});

test('each hazard is within 50 m of its own route and no other', async () => {
  const expected = {
    cubbonFlooding: 'cubbon',
    ulsoorDamagedRoad: 'ulsoor',
    lalbaghAnimals: 'lalbagh',
    lalbaghConstruction: 'lalbagh',
    indiranagarConstruction: 'indiranagar',
    sankeyLighting: 'sankey',
  };
  const routes = await Route.find();

  for (const [reportName, routeName] of Object.entries(expected)) {
    const report = await Report.findById(DEMO_IDS.reports[reportName]);
    const nearby = routes
      .filter(
        (route) =>
          pointToLineDistance(
            point([...report.location.coordinates]),
            lineString(route.geometry.toObject().coordinates),
            { units: 'meters' }
          ) <= 50
      )
      .map((route) => String(route._id));

    assert.deepEqual(nearby, [DEMO_IDS.routes[routeName]], reportName);
  }
});

test('route distance matches the line drawn on the map', async () => {
  for (const route of await Route.find()) {
    const km = length(lineString(route.geometry.toObject().coordinates), { units: 'kilometers' });
    assert.ok(Math.abs(route.distanceKm - km) <= 0.05, `${route.name}: ${route.distanceKm} vs ${km}`);
  }
});

test('hazard alerts only go to people who saved the route and did not report it', async () => {
  const routeOf = {
    cubbonFlooding: 'cubbon',
    ulsoorDamagedRoad: 'ulsoor',
    lalbaghAnimals: 'lalbagh',
    lalbaghConstruction: 'lalbagh',
    indiranagarConstruction: 'indiranagar',
    sankeyLighting: 'sankey',
  };

  for (const alert of await Alert.find()) {
    const report = await Report.findById(alert.reportId);
    const recipient = await User.findById(alert.recipientId);
    const reportName = Object.keys(DEMO_IDS.reports).find(
      (name) => DEMO_IDS.reports[name] === String(report._id)
    );

    assert.notEqual(String(report.createdBy), String(recipient._id));
    assert.ok(recipient.savedRoutes.map(String).includes(DEMO_IDS.routes[routeOf[reportName]]));
  }
});
