// Shared Leaflet settings and marker icons.
import L from 'leaflet';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MapPin } from 'lucide-react';
import { HAZARDS } from '../../utils/hazardInfo.js';

export const TILES = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};

export const BENGALURU = [12.975, 77.595];

// GeoJSON stores [longitude, latitude]; Leaflet wants [latitude, longitude].
export const toLatLng = ([longitude, latitude]) => [latitude, longitude];

const pin = (html, classes, size) =>
  L.divIcon({ html, className: `map-pin ${classes}`, iconSize: [size, size] });

const iconHtml = (Icon, size) => renderToStaticMarkup(createElement(Icon, { size }));

export function hazardIcon(hazardType, status, selected) {
  const classes = `map-pin-${status} ${selected ? 'map-pin-selected' : ''}`;
  return pin(iconHtml(HAZARDS[hazardType].Icon, 18), classes, 36);
}

export const startIcon = pin('S', 'map-pin-start', 24);
export const endIcon = pin('F', 'map-pin-end', 24);
export const pickIcon = pin(iconHtml(MapPin, 22), 'map-pin-active', 40);
