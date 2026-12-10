// Page 4: two routes side by side.
import api from '../api.js';
import useApi from '../hooks/useApi.js';
import { useTimeOfDay } from '../context/TimeOfDayContext.jsx';
import { useCompare } from '../context/CompareContext.jsx';
import { timeAgo } from '../utils/format.js';
import { RISKS } from '../utils/hazardInfo.js';
import PageHeader from '../components/common/PageHeader.jsx';
import TimeOfDayToggle from '../components/common/TimeOfDayToggle.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import CompareCard from '../components/routes/CompareCard.jsx';

const ROWS = [
  ['Reported risk', (route) => RISKS[route.risk.level].label],
  ['Location', (route) => route.location],
  ['Distance', (route) => `${route.distanceKm} km`],
  ['Active hazards', (route) => route.risk.activeCount],
  ['Disputed reports', (route) => route.risk.disputedCount],
  ['Unverified reports', (route) => route.risk.unverifiedCount],
  ['Outdated reports', (route) => route.risk.outdatedCount],
  [
    'Last community check',
    ({ risk }) => (risk.lastCommunityCheckAt ? timeAgo(risk.lastCommunityCheckAt) : 'None yet'),
  ],
];

export default function CompareRoutes() {
  const { timeOfDay } = useTimeOfDay();
  const { ids, choose } = useCompare();
  const [a = '', b = ''] = ids;
  const ready = Boolean(a && b && a !== b);

  const routes = useApi(
    (signal) => api.get('/routes', { params: { time: timeOfDay }, signal }),
    [timeOfDay]
  );
  const comparison = useApi(
    (signal) =>
      ready
        ? api.get('/routes/compare', { params: { a, b, time: timeOfDay }, signal })
        : Promise.resolve(null),
    [a, b, timeOfDay]
  );

  // Ignore an older answer while a new pair is loading.
  const result = comparison.data;
  const current =
    ready && result?.routes[0]._id === a && result.routes[1]._id === b ? result : null;

  return (
    <>
      <PageHeader
        title="Compare Routes"
        description="Weigh two routes using what the community has reported."
      >
        <TimeOfDayToggle />
      </PageHeader>

      {routes.error && <ErrorMessage message={routes.error} onRetry={routes.reload} />}

      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-2">
        {[a, b].map((value, index) => (
          <label key={index} className="text-sm font-semibold">
            {index === 0 ? 'First route' : 'Second route'}
            <select
              className="field mt-1 font-normal"
              value={value}
              onChange={(event) => choose(index, event.target.value)}
            >
              <option value="">Choose a route</option>
              {routes.data?.map((route) => (
                <option
                  key={route._id}
                  value={route._id}
                  disabled={route._id === (index === 0 ? b : a)}
                >
                  {route.name}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      {!ready && (
        <EmptyState title="Choose two different routes">
          Pick them above, or press Compare on the route cards.
        </EmptyState>
      )}
      {ready && comparison.error && (
        <ErrorMessage message={comparison.error} onRetry={comparison.reload} />
      )}
      {ready && !current && !comparison.error && <LoadingState label="Comparing…" />}

      {current && (
        <>
          <p role="status" className="card mb-4 border-l-4 border-l-blue-700 p-4 text-sm">
            {current.suggestion.message}
          </p>

          <div className="mb-4 grid gap-4 md:grid-cols-2">
            {current.routes.map((route) => (
              <CompareCard
                key={route._id}
                route={route}
                suggested={route._id === current.suggestion.routeId}
              />
            ))}
          </div>

          <div className="card overflow-x-auto">
            <table className="w-full table-fixed text-left text-sm">
              <caption className="sr-only">The two routes side by side</caption>
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="p-3">
                    <span className="sr-only">Measure</span>
                  </th>
                  {current.routes.map((route) => (
                    <th key={route._id} scope="col" className="p-3 font-bold">
                      {route.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map(([label, value]) => (
                  <tr key={label} className="border-b border-line last:border-0">
                    <th scope="row" className="p-3 font-normal text-muted">
                      {label}
                    </th>
                    {current.routes.map((route) => (
                      <td key={route._id} className="p-3 font-semibold tabular-nums">
                        {value(route)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-muted">
            Reported risk reflects community reports only. No route is guaranteed safe.
          </p>
        </>
      )}
    </>
  );
}
