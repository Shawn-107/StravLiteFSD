import { Link } from 'react-router';
import { Star } from 'lucide-react';
import RouteMap from './RouteMap.jsx';
import RiskBadge from './RiskBadge.jsx';
import SaveRouteButton from './SaveRouteButton.jsx';

export default function CompareCard({ route, suggested }) {
  return (
    <article className={`card overflow-hidden ${suggested ? 'border-green-700 ring-2 ring-green-700' : ''}`}>
      <RouteMap
        route={route}
        hazards={route.hazards.filter((hazard) => hazard.status !== 'resolved')}
        preview
        className="h-52"
      />
      <div className="space-y-3 p-4">
        {suggested && (
          <p className="badge bg-green-50 text-green-800">
            <Star className="size-4" aria-hidden="true" />
            Fewer reported concerns
          </p>
        )}
        <div>
          <h2 className="text-lg font-bold">{route.name}</h2>
          <p className="text-sm text-muted">{route.location}</p>
        </div>
        <RiskBadge level={route.risk.level} />
        <p className="text-sm text-muted">{route.risk.reason}</p>
        <div className="flex flex-wrap gap-2">
          <Link to={`/routes/${route._id}`} className="btn-primary">
            View Route<span className="sr-only">: {route.name}</span>
          </Link>
          <SaveRouteButton routeId={route._id} routeName={route.name} />
          <Link to={`/activity?route=${route._id}`} className="btn-secondary">
            Start Safety Mode<span className="sr-only">: {route.name}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
