import { Link } from 'react-router';
import RiskBadge from '../routes/RiskBadge.jsx';
import SaveRouteButton from '../routes/SaveRouteButton.jsx';
import { HAZARDS, STATUSES } from '../../utils/hazardInfo.js';
import { timeAgo } from '../../utils/format.js';

export default function SavedRoutes({ routes }) {
  if (routes.length === 0) {
    return (
      <p className="card p-4 text-sm text-muted">
        No saved routes yet. <Link to="/" className="font-semibold underline">Explore routes</Link>{' '}
        and press Save.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {routes.map((route) => (
        <li key={route._id} className="card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">{route.name}</h3>
            <RiskBadge level={route.risk.level} />
          </div>
          <p className="mt-1 text-sm text-muted">
            {route.distanceKm} km.{' '}
            {route.latestHazard
              ? `Latest: ${HAZARDS[route.latestHazard.hazardType].label.toLowerCase()} (${STATUSES[route.latestHazard.status].label.toLowerCase()}), reported ${timeAgo(route.latestHazard.createdAt)}.`
              : 'No current hazard reports.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to={`/routes/${route._id}`} className="btn-secondary">
              View Route<span className="sr-only">: {route.name}</span>
            </Link>
            <SaveRouteButton routeId={route._id} routeName={route.name} />
          </div>
        </li>
      ))}
    </ul>
  );
}
