// The reported risk of a route. This reflects community information only
// and never means a route is guaranteed safe.
import { ROUTE_CHECK_HOURS } from '../config/hazards.js';

// Poor lighting is information only during the day.
export function affectsRisk(hazard, timeOfDay) {
  return !(hazard.hazardType === 'poor_lighting' && timeOfDay === 'day');
}

export function getRouteRisk({ hazards, routeChecks, timeOfDay = 'day', now = new Date() }) {
  const relevant = hazards.filter((hazard) => affectsRisk(hazard, timeOfDay));
  const count = (status) => relevant.filter((hazard) => hazard.status === status).length;

  const activeCount = count('active');
  const disputedCount = count('disputed');
  const unverifiedCount = count('unverified');

  const checkTimes = routeChecks
    .filter((check) => check.checkType === 'no_problems')
    .map((check) => check.createdAt.getTime());
  const lastRouteCheckAt = checkTimes.length ? new Date(Math.max(...checkTimes)) : null;
  const recentlyChecked =
    lastRouteCheckAt !== null && now - lastRouteCheckAt <= ROUTE_CHECK_HOURS * 3600000;

  let level = 'unknown';
  let reason;
  if (activeCount + disputedCount > 0) {
    level = 'high';
    reason = 'At least one hazard is active or disputed.';
  } else if (unverifiedCount > 0) {
    reason = 'A reported hazard has not been verified yet.';
  } else if (!recentlyChecked) {
    reason = `Nobody has checked this route in the last ${ROUTE_CHECK_HOURS} hours.`;
  } else {
    level = 'low';
    reason = 'Checked recently, with no unresolved hazard reports.';
  }

  return {
    level,
    reason,
    activeCount,
    disputedCount,
    unverifiedCount,
    outdatedCount: count('outdated'),
    hazardCount: activeCount + disputedCount + unverifiedCount,
    lastRouteCheckAt,
  };
}
