import { Link } from 'react-router';
import { MapPin } from 'lucide-react';
import RouteMap from './RouteMap.jsx';
import RiskBadge from './RiskBadge.jsx';
import SaveRouteButton from './SaveRouteButton.jsx';
import CompareToggleButton from './CompareToggleButton.jsx';
import { ACTIVITIES } from '../../utils/hazardInfo.js';
import { timeAgo } from '../../utils/format.js';

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export default function RouteCard({ route }) {
  const { label, Icon } = ACTIVITIES[route.activityType];
  const { risk } = route;

  return (
    <article className="card flex flex-col overflow-hidden">
      <RouteMap route={route} preview className="h-40" />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h2 className="text-lg font-bold">
            <Link to={`/routes/${route._id}`} className="hover:text-action">
              {route.name}
            </Link>
          </h2>
          <p className="flex items-center gap-1 text-sm text-muted">
            <MapPin className="size-4" aria-hidden="true" />
            {route.location}
          </p>
        </div>

        <dl className="flex gap-8">
          <div>
            <dt className="text-xs text-muted">Distance</dt>
            <dd className="text-xl font-bold tabular-nums">{route.distanceKm} km</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Activity</dt>
            <dd className="flex h-7 items-center gap-1 font-semibold">
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </dd>
          </div>
        </dl>

        <div>
          <RiskBadge level={risk.level} />
        </div>
        <p className="text-sm text-muted">
          {plural(risk.hazardCount, 'current hazard report')}
          {risk.outdatedCount > 0 && ` · ${risk.outdatedCount} outdated`}
          <br />
          {risk.lastCommunityCheckAt
            ? `Last community check ${timeAgo(risk.lastCommunityCheckAt)}`
            : 'No community checks yet'}
        </p>

        <div className="mt-auto grid grid-cols-2 gap-2">
          <Link to={`/routes/${route._id}`} className="btn-primary col-span-2">
            View Route<span className="sr-only">: {route.name}</span>
          </Link>
          <SaveRouteButton routeId={route._id} routeName={route.name} compact />
          <CompareToggleButton routeId={route._id} routeName={route.name} />
        </div>
      </div>
    </article>
  );
}
