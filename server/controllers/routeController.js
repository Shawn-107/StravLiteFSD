// Route list (search, filter, sort), comparison, details and route checks.
import Route from '../models/Route.js';
import Check from '../models/Check.js';
import HttpError from '../utils/HttpError.js';
import { isObjectId } from '../utils/validation.js';
import { choice, timeOfDay } from '../utils/query.js';
import { addHazardsAndRisk } from '../services/routeData.js';
import { suggestRoute } from '../services/compare.js';

const RISK_ORDER = { low: 0, unknown: 1, high: 2 };

const SORTS = {
  name: (a, b) => a.name.localeCompare(b.name),
  distance: (a, b) => a.distanceKm - b.distanceKm || a.name.localeCompare(b.name),
  risk: (a, b) =>
    RISK_ORDER[a.risk.level] - RISK_ORDER[b.risk.level] || a.name.localeCompare(b.name),
};

function distance(query, name, fallback) {
  const value = query[name];
  if (value === undefined || value === '') return fallback;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new HttpError(400, `Invalid ${name}`);
  return number;
}

async function findRoute(id) {
  if (!isObjectId(id)) throw new HttpError(400, 'Invalid route ID');
  const route = await Route.findById(id).lean();
  if (!route) throw new HttpError(404, 'Route not found');
  return route;
}

// GET /api/routes?search=&activity=&minKm=&maxKm=&risk=&sort=&time=
export async function listRoutes(req, res) {
  const { query } = req;
  const activity = choice(query, 'activity', ['running', 'cycling'], null);
  const risk = choice(query, 'risk', Object.keys(RISK_ORDER), null);
  const sort = choice(query, 'sort', Object.keys(SORTS), 'name');
  const minKm = distance(query, 'minKm', 0);
  const maxKm = distance(query, 'maxKm', Infinity);
  const time = timeOfDay(query);
  const search = typeof query.search === 'string' ? query.search.trim().toLowerCase() : '';

  const routes = await addHazardsAndRisk(await Route.find().lean(), time);

  const matches = routes
    .filter(
      (route) =>
        (!search || `${route.name} ${route.location}`.toLowerCase().includes(search)) &&
        (!activity || route.activityType === activity) &&
        (!risk || route.risk.level === risk) &&
        route.distanceKm >= minKm &&
        route.distanceKm <= maxKm
    )
    .sort(SORTS[sort])
    // The list only needs the summary, not every hazard.
    .map(({ hazards, ...route }) => route);

  res.json({ success: true, data: matches });
}

// GET /api/routes/compare?a=&b=&time=
export async function compareRoutes(req, res) {
  const time = timeOfDay(req.query);
  const { a, b } = req.query;
  if (!a || !b) throw new HttpError(400, 'Choose two routes');
  if (a === b) throw new HttpError(400, 'Choose two different routes');

  const routes = await addHazardsAndRisk([await findRoute(a), await findRoute(b)], time);

  res.json({ success: true, data: { routes, suggestion: suggestRoute(routes) } });
}

// GET /api/routes/:id?time=
export async function getRoute(req, res) {
  const time = timeOfDay(req.query);
  const route = await findRoute(req.params.id);
  const [detailed] = await addHazardsAndRisk([route], time);

  res.json({ success: true, data: detailed });
}

// POST /api/routes/:id/checks  - "No problems seen"
export async function addRouteCheck(req, res) {
  const time = timeOfDay(req.query);
  const route = await findRoute(req.params.id);

  if (req.body?.checkType !== 'no_problems') {
    throw new HttpError(400, 'A route check must be "no_problems"');
  }
  await Check.create({ userId: req.user._id, routeId: route._id, checkType: 'no_problems' });

  const [detailed] = await addHazardsAndRisk([route], time);
  res.status(201).json({ success: true, data: detailed });
}
