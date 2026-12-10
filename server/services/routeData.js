// Reads reports, checks and routes from MongoDB and adds the calculated parts.
import Report from '../models/Report.js';
import Route from '../models/Route.js';
import Check from '../models/Check.js';
import { getReportStatus, latestChecksPerUser, validityMs } from './hazardStatus.js';
import { getRouteRisk, affectsRisk } from './routeRisk.js';
import { isNearRoute } from './proximity.js';

// Adds status, confirmation counts and history to one report.
function describeReport(report, checks, now) {
  const counted = latestChecksPerUser(report, checks);
  const countOf = (type) => counted.filter((check) => check.checkType === type).length;
  const times = counted.map((check) => check.createdAt.getTime());

  return {
    ...report,
    status: getReportStatus(report, checks, now),
    confirmations: { stillThere: countOf('still_there'), cleared: countOf('cleared') },
    lastVerifiedAt: times.length ? new Date(Math.max(...times)) : null,
    validUntil: new Date(report.validityStartedAt.getTime() + validityMs(report.hazardType)),
    history: checks.map((check) => ({
      _id: check._id,
      user: check.userId,
      checkType: check.checkType,
      createdAt: check.createdAt,
      invalidated: check.invalidated,
    })),
  };
}

// Reports matching the filter, newest first.
export async function loadReports(filter = {}, now = new Date()) {
  const reports = await Report.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .populate('createdBy', 'name avatar')
    .lean();
  const checks = await Check.find({ reportId: { $in: reports.map((report) => report._id) } })
    .sort({ createdAt: -1 })
    .populate('userId', 'name')
    .lean();

  return reports.map((report) =>
    describeReport(
      report,
      checks.filter((check) => String(check.reportId) === String(report._id)),
      now
    )
  );
}

// Adds the nearby hazards and the reported risk to each route.
export async function addHazardsAndRisk(routes, timeOfDay = 'day', now = new Date()) {
  const reports = await loadReports({}, now);
  const routeChecks = await Check.find({
    routeId: { $in: routes.map((route) => route._id) },
  }).lean();

  return routes.map((route) => {
    const hazards = reports
      .filter((report) => isNearRoute(report.location.coordinates, route.geometry.coordinates))
      .map((report) => ({ ...report, affectsRisk: affectsRisk(report, timeOfDay) }));

    const risk = getRouteRisk({
      hazards,
      routeChecks: routeChecks.filter((check) => String(check.routeId) === String(route._id)),
      timeOfDay,
      now,
    });

    // The newest route check or hazard check that matters at this time of day.
    const checkTimes = [
      risk.lastRouteCheckAt,
      ...hazards.filter((hazard) => hazard.affectsRisk).map((hazard) => hazard.lastVerifiedAt),
    ].filter(Boolean);

    return {
      ...route,
      hazards,
      risk: {
        ...risk,
        lastCommunityCheckAt: checkTimes.length ? new Date(Math.max(...checkTimes)) : null,
      },
    };
  });
}

// Names of the routes a point is within 50 m of.
export async function findNearbyRoutes(coordinates) {
  const routes = await Route.find({}, 'name geometry').lean();
  return routes
    .filter((route) => isNearRoute(coordinates, route.geometry.coordinates))
    .map((route) => ({ _id: route._id, name: route.name }));
}
