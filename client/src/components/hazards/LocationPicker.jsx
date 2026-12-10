// A map where you tap to drop a pin. With a route chosen, a tap near its line
// snaps onto it. The latitude and longitude boxes do the same job by keyboard.
import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, useMap, useMapEvents } from 'react-leaflet';
import { TILES, BENGALURU, toLatLng, pickIcon } from '../routes/mapSetup.js';
import { snapToRoute, snapRange } from '../../utils/snapToRoute.js';

// Passes taps and drags on, moved onto the chosen route when close enough.
function usePick(route, onPick) {
  const map = useMap();
  return (latLng) => {
    const { lat, lng } = latLng.wrap();
    if (!route) return onPick(lat, lng);

    const { coordinates } = snapToRoute(
      [lng, lat],
      route.geometry.coordinates,
      snapRange(lat, map.getZoom())
    );
    onPick(coordinates[1], coordinates[0]);
  };
}

function PinLayer({ route, position, onPick }) {
  const pick = usePick(route, onPick);
  const map = useMapEvents({ click: (event) => pick(event.latlng) });
  const shownRoute = useRef(route?._id);

  // Zoom to a route when a different one is chosen.
  useEffect(() => {
    if (route && route._id !== shownRoute.current) {
      map.fitBounds(route.geometry.coordinates.map(toLatLng), { padding: [24, 24] });
    }
    shownRoute.current = route?._id;
  }, [route?._id, map]);

  // Follow the marker if typed coordinates move it off screen.
  useEffect(() => {
    if (position && !map.getBounds().contains(position)) map.panTo(position);
  }, [position?.[0], position?.[1], map]);

  return position ? (
    <Marker
      position={position}
      icon={pickIcon}
      title="Selected hazard location"
      alt="Selected hazard location"
      draggable
      eventHandlers={{ dragend: (event) => pick(event.target.getLatLng()) }}
    />
  ) : null;
}

// Where the map starts: the hazard, else the chosen route, else every route.
function startingView(position, routes, route) {
  if (position) return { center: position, zoom: 16 };
  const points = (route ? [route] : routes).flatMap((item) =>
    item.geometry.coordinates.map(toLatLng)
  );
  return points.length ? { bounds: points } : { center: BENGALURU, zoom: 13 };
}

export default function LocationPicker({ routes, routeId, position, onPick }) {
  const route = routes.find((item) => item._id === routeId);

  return (
    <div role="group" aria-label="Choose the hazard location on the map" className="isolate">
      <MapContainer {...startingView(position, routes, route)} className="h-80 w-full rounded-md">
        <TileLayer {...TILES} />
        {routes.map((item) => (
          <Polyline
            key={item._id}
            positions={item.geometry.coordinates.map(toLatLng)}
            pathOptions={{
              color: '#fc5200',
              weight: item._id === routeId ? 5 : 3,
              opacity: item._id === routeId ? 1 : 0.55,
            }}
          />
        ))}
        <PinLayer route={route} position={position} onPick={onPick} />
      </MapContainer>
    </div>
  );
}
