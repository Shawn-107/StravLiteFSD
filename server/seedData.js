// DEMONSTRATION DATA ONLY. The people, contacts, routes and hazards below are
// made up. The hazards are not real dangers at these places in Bengaluru.
// Route lines are rough hand-drawn shapes, not surveyed paths.
import { length, lineString } from '@turf/turf';
import User from './models/User.js';
import Route from './models/Route.js';
import Report from './models/Report.js';
import Check from './models/Check.js';
import Alert from './models/Alert.js';
import Group from './models/Group.js';
import Incident from './models/Incident.js';

// Fixed IDs let the seed script run many times without making duplicates.
const id = (prefix, number) => `${prefix}${String(number).padStart(21, '0')}`;

export const DEMO_IDS = {
  users: { aarav: id('650', 1), meera: id('650', 2), kabir: id('650', 3) },
  routes: {
    cubbon: id('651', 1),
    ulsoor: id('651', 2),
    lalbagh: id('651', 3),
    indiranagar: id('651', 4),
    sankey: id('651', 5),
    hebbal: id('651', 6),
  },
  reports: {
    cubbonFlooding: id('652', 1),
    ulsoorDamagedRoad: id('652', 2),
    lalbaghAnimals: id('652', 3),
    lalbaghConstruction: id('652', 4),
    indiranagarConstruction: id('652', 5),
    sankeyLighting: id('652', 6),
  },
  group: id('655', 1),
};

// Points are [longitude, latitude].
const ROUTES = {
  cubbon: {
    name: 'Cubbon Park Loop',
    location: 'Cubbon Park, Bengaluru',
    activityType: 'running',
    description: 'A shaded loop around the central park.',
    points: [
      [77.5897, 12.9777], [77.5925, 12.9794], [77.5958, 12.978], [77.5972, 12.9751],
      [77.595, 12.9728], [77.5915, 12.9733], [77.5895, 12.9754], [77.5897, 12.9777],
    ],
  },
  ulsoor: {
    name: 'Ulsoor Lake Circuit',
    location: 'Halasuru, Bengaluru',
    activityType: 'running',
    description: 'A flat circuit around the lake.',
    points: [
      [77.617, 12.979], [77.6215, 12.9795], [77.6235, 12.9825], [77.622, 12.986],
      [77.619, 12.9875], [77.6165, 12.985], [77.616, 12.9815], [77.617, 12.979],
    ],
  },
  lalbagh: {
    name: 'Lalbagh Garden Circuit',
    location: 'Lalbagh, Bengaluru',
    activityType: 'running',
    description: 'A morning circuit around the botanical garden.',
    points: [
      [77.58, 12.949], [77.5815, 12.953], [77.585, 12.9545], [77.5895, 12.953],
      [77.5905, 12.9495], [77.587, 12.9465], [77.5825, 12.9468], [77.58, 12.949],
    ],
  },
  indiranagar: {
    name: 'Indiranagar Evening Ride',
    location: 'Indiranagar, Bengaluru',
    activityType: 'cycling',
    description: 'A north-bound ride that turns west at the top.',
    points: [
      [77.6408, 12.961], [77.6411, 12.966], [77.6413, 12.971], [77.6411, 12.976],
      [77.6405, 12.9783], [77.636, 12.9784], [77.63, 12.9786],
    ],
  },
  sankey: {
    name: 'Sankey Tank Loop',
    location: 'Malleshwaram, Bengaluru',
    activityType: 'running',
    description: 'A short loop beside the water.',
    points: [
      [77.571, 13.006], [77.575, 13.0055], [77.5775, 13.0085], [77.5762, 13.012],
      [77.573, 13.0135], [77.5705, 13.0105], [77.571, 13.006],
    ],
  },
  hebbal: {
    name: 'Palace to Hebbal Ride',
    location: 'North Bengaluru',
    activityType: 'cycling',
    description: 'A longer point-to-point ride heading north.',
    points: [
      [77.5868, 12.9855], [77.585, 12.992], [77.5848, 12.999], [77.5868, 13.007],
      [77.588, 13.016], [77.5893, 13.025], [77.591, 13.035],
    ],
  },
};

// A point halfway along one segment of a route, so a hazard sits on the line.
function onRoute(routeKey, segment) {
  const [a, b] = ROUTES[routeKey].points.slice(segment, segment + 2);
  return { type: 'Point', coordinates: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
}

// Dates are relative to "now" so the demo statuses make sense on the day you seed.
function buildSeedData(now = new Date()) {
  const hoursAgo = (hours) => new Date(now.getTime() - hours * 3600000);
  const dated = (hours) => ({ createdAt: hoursAgo(hours), updatedAt: hoursAgo(hours) });
  const { users: U, routes: R, reports: H } = DEMO_IDS;

  const user = (key, name, avatar, preferredActivity, savedRoutes, emergencyContacts) => ({
    _id: U[key],
    name,
    avatar,
    preferredActivity,
    savedRoutes: savedRoutes.map((route) => R[route]),
    emergencyContacts,
    groupId: DEMO_IDS.group,
    ...dated(720),
  });

  const users = [
    user('aarav', 'Aarav Demo', 'AD', 'running', ['cubbon', 'ulsoor'], [
      { _id: id('656', 1), name: 'Priya Demo', relationship: 'Sister', phone: '+91 00000 00001' },
      { _id: id('656', 2), name: 'Rohan Demo', relationship: 'Friend', email: 'rohan.demo@example.com' },
    ]),
    user('meera', 'Meera Demo', 'MD', 'cycling', ['cubbon', 'indiranagar', 'sankey'], [
      { _id: id('656', 3), name: 'Anil Demo', relationship: 'Father', phone: '+91 00000 00003' },
    ]),
    user('kabir', 'Kabir Demo', 'KD', 'running', ['indiranagar', 'lalbagh'], [
      { _id: id('656', 4), name: 'Sana Demo', relationship: 'Partner', email: 'sana.demo@example.com' },
    ]),
  ];

  const routes = Object.entries(ROUTES).map(([key, { points, ...details }]) => ({
    _id: R[key],
    ...details,
    distanceKm: Number(length(lineString(points), { units: 'kilometers' }).toFixed(2)),
    geometry: { type: 'LineString', coordinates: points },
    ...dated(720),
  }));

  // validSince: hours since the report was created or last confirmed "still there".
  const report = (key, author, hazardType, location, createdHours, validSince, description) => ({
    _id: H[key],
    createdBy: U[author],
    hazardType,
    description,
    location,
    validityStartedAt: hoursAgo(validSince),
    isDemo: true,
    ...dated(createdHours),
  });

  // The comment on each line is the status it is designed to show.
  const reports = [
    report('cubbonFlooding', 'aarav', 'flooding', onRoute('cubbon', 1), 5, 2,
      'Demo: water covering the path after rain.'), // Active
    report('ulsoorDamagedRoad', 'meera', 'damaged_road', onRoute('ulsoor', 2), 72, 48,
      'Demo: broken paving near the lake edge.'), // Disputed
    report('lalbaghAnimals', 'kabir', 'stray_animals', onRoute('lalbagh', 1), 10, 10,
      'Demo: group of dogs chasing runners.'), // Resolved
    report('lalbaghConstruction', 'aarav', 'construction', onRoute('lalbagh', 4), 240, 240,
      'Demo: barriers narrowing the path.'), // Outdated
    report('indiranagarConstruction', 'kabir', 'construction', onRoute('indiranagar', 1), 20, 20,
      'Demo: lane closed for road work.'), // Unverified
    report('sankeyLighting', 'aarav', 'poor_lighting', onRoute('sankey', 2), 48, 24,
      'Demo: several street lamps not working.'), // Active, matters at night
  ];

  const reportCheck = (number, userKey, reportKey, checkType, hours) => ({
    _id: id('653', number),
    userId: U[userKey],
    reportId: H[reportKey],
    checkType,
    createdAt: hoursAgo(hours),
  });
  const routeCheck = (number, userKey, routeKey, hours) => ({
    _id: id('653', number),
    userId: U[userKey],
    routeId: R[routeKey],
    checkType: 'no_problems',
    createdAt: hoursAgo(hours),
  });

  const checks = [
    reportCheck(1, 'meera', 'cubbonFlooding', 'still_there', 2),
    reportCheck(2, 'aarav', 'ulsoorDamagedRoad', 'still_there', 48),
    reportCheck(3, 'kabir', 'ulsoorDamagedRoad', 'cleared', 24),
    reportCheck(4, 'aarav', 'lalbaghAnimals', 'cleared', 3),
    reportCheck(5, 'meera', 'lalbaghAnimals', 'cleared', 1),
    reportCheck(6, 'meera', 'sankeyLighting', 'still_there', 24),
    routeCheck(7, 'meera', 'lalbagh', 2),
    routeCheck(8, 'aarav', 'indiranagar', 5),
    routeCheck(9, 'kabir', 'sankey', 3),
    routeCheck(10, 'meera', 'hebbal', 72), // too old to count
  ];

  const alert = (number, recipient, reportKey, routeKey, hours, isRead = false) => ({
    _id: id('654', number),
    recipientId: U[recipient],
    type: 'hazard',
    title: `New demo hazard on ${ROUTES[routeKey].name}`,
    message: 'A hazard was reported near a route you saved.',
    routeIds: [R[routeKey]],
    reportId: H[reportKey],
    isRead,
    ...dated(hours),
  });

  const alerts = [
    alert(1, 'meera', 'cubbonFlooding', 'cubbon', 5),
    alert(2, 'aarav', 'ulsoorDamagedRoad', 'ulsoor', 72),
    alert(3, 'meera', 'indiranagarConstruction', 'indiranagar', 20),
    alert(4, 'kabir', 'lalbaghConstruction', 'lalbagh', 240, true),
  ];

  const groups = [
    {
      _id: DEMO_IDS.group,
      name: 'Demo Sunrise Crew',
      createdBy: U.aarav,
      memberIds: Object.values(U),
      ...dated(720),
    },
  ];

  return { users, routes, reports, checks, alerts, groups };
}

// Adds any demo record that is missing and leaves existing records alone.
// With reset: true it first deletes ALL StravLite data, then seeds again.
export async function seedDatabase({ reset = false } = {}) {
  const models = [User, Route, Report, Check, Alert, Group, Incident];
  if (reset) {
    await Promise.all(models.map((Model) => Model.deleteMany({})));
  }
  await Promise.all(models.map((Model) => Model.init())); // make sure indexes exist

  const data = buildSeedData();
  const collections = [
    [User, data.users],
    [Route, data.routes],
    [Report, data.reports],
    [Check, data.checks],
    [Alert, data.alerts],
    [Group, data.groups],
  ];

  let added = 0;
  for (const [Model, documents] of collections) {
    for (const document of documents) {
      if (await Model.exists({ _id: document._id })) continue;
      // timestamps: false keeps the past dates set above.
      await new Model(document).save({ timestamps: false });
      added += 1;
    }
  }
  return added;
}
