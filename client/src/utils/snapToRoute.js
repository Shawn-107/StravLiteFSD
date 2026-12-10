// Moves a tapped point onto the chosen route when it is close enough.
// Points are [longitude, latitude].
import { lineString, nearestPointOnLine, point } from '@turf/turf';

// 100 m, or about 20 pixels when the map is zoomed out, whichever is more.
export function snapRange(latitude, zoom) {
  const metresPerPixel = (156543 * Math.cos((latitude * Math.PI) / 180)) / 2 ** zoom;
  return Math.max(100, 20 * metresPerPixel);
}

export function snapToRoute(coordinates, routeCoordinates, range) {
  const nearest = nearestPointOnLine(lineString(routeCoordinates), point(coordinates), {
    units: 'meters',
  });

  return nearest.properties.pointDistance <= range
    ? { coordinates: nearest.geometry.coordinates, snapped: true }
    : { coordinates, snapped: false };
}

export function metresFromRoute(coordinates, routeCoordinates) {
  return nearestPointOnLine(lineString(routeCoordinates), point(coordinates), { units: 'meters' })
    .properties.pointDistance;
}
