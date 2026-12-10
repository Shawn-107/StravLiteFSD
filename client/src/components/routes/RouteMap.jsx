// A route line with its start, finish and hazard markers.
import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import { TILES, toLatLng, hazardIcon, startIcon, endIcon } from './mapSetup.js';
import { HAZARDS, STATUSES } from '../../utils/hazardInfo.js';

// Moves to a hazard and opens its popup when it is chosen from the list.
function FocusHazard({ focus, markers }) {
  const map = useMap();

  useEffect(() => {
    const marker = focus && markers.current.get(focus.id);
    if (!marker) return;
    map.setView(marker.getLatLng(), Math.max(map.getZoom(), 16), { animate: false });
    marker.openPopup();
  }, [focus, map, markers]);

  return null;
}

export default function RouteMap({
  route,
  hazards = [],
  selectedId,
  focus,
  onSelectHazard,
  onOpenReport,
  preview = false,
  className = '',
}) {
  const markers = useRef(new Map());
  const line = route.geometry.coordinates.map(toLatLng);
  const start = line[0];
  const end = line[line.length - 1];
  const isLoop = start[0] === end[0] && start[1] === end[1];

  return (
    // "isolate" stops the map's layers from covering the navigation bars.
    <div role="group" aria-label={`Map of ${route.name}`} className={`isolate ${className}`}>
      <MapContainer
        key={route._id}
        bounds={line}
        boundsOptions={{ padding: [24, 24] }}
        className="h-full w-full"
        // Card previews are pictures: no dragging, so phones can scroll past.
        dragging={!preview}
        touchZoom={!preview}
        scrollWheelZoom={!preview}
        doubleClickZoom={!preview}
        boxZoom={!preview}
        keyboard={!preview}
        zoomControl={!preview}
      >
        <TileLayer {...TILES} />
        <Polyline positions={line} pathOptions={{ color: '#fc5200', weight: 4 }} />
        <Marker position={start} icon={startIcon} interactive={false} keyboard={false} />
        {!isLoop && <Marker position={end} icon={endIcon} interactive={false} keyboard={false} />}

        {hazards.map((hazard) => {
          const label = `${HAZARDS[hazard.hazardType].label}, ${STATUSES[hazard.status].label}`;
          return (
            <Marker
              key={hazard._id}
              position={toLatLng(hazard.location.coordinates)}
              icon={hazardIcon(hazard.hazardType, hazard.status, hazard._id === selectedId)}
              title={label}
              alt={label}
              ref={(marker) => {
                if (marker) markers.current.set(hazard._id, marker);
                else markers.current.delete(hazard._id);
              }}
              eventHandlers={{ click: () => onSelectHazard?.(hazard._id) }}
            >
              <Popup>
                <strong>{label}</strong>
                {hazard.description && <span className="block">{hazard.description}</span>}
                {onOpenReport && (
                  <button
                    type="button"
                    className="mt-2 cursor-pointer font-semibold text-action underline"
                    onClick={() => onOpenReport(hazard._id)}
                  >
                    Go to report
                  </button>
                )}
              </Popup>
            </Marker>
          );
        })}
        <FocusHazard focus={focus} markers={markers} />
      </MapContainer>
    </div>
  );
}
