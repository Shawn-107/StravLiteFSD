// Distance between a hazard and a route, using Turf.js.
import { point, lineString, pointToLineDistance } from '@turf/turf';
import { PROXIMITY_METRES } from '../config/hazards.js';

// Shortest distance from the point to ANY part of the line, not only its corners.
export function distanceToRouteMetres(coordinates, routeCoordinates) {
  return pointToLineDistance(point(coordinates), lineString(routeCoordinates), {
    units: 'meters',
  });
}

export function isNearRoute(coordinates, routeCoordinates) {
  return distanceToRouteMetres(coordinates, routeCoordinates) <= PROXIMITY_METRES;
}
