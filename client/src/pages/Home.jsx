// Page 1: explore routes.
import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import api from '../api.js';
import useApi from '../hooks/useApi.js';
import { useTimeOfDay } from '../context/TimeOfDayContext.jsx';
import { routeQuery } from '../utils/format.js';
import PageHeader from '../components/common/PageHeader.jsx';
import TimeOfDayToggle from '../components/common/TimeOfDayToggle.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import SuccessMessage from '../components/common/SuccessMessage.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import FilterBar from '../components/routes/FilterBar.jsx';
import RouteCard from '../components/routes/RouteCard.jsx';
import CompareTray from '../components/routes/CompareTray.jsx';

const FILTER_NAMES = ['search', 'activity', 'distance', 'risk', 'sort'];

export default function Home() {
  const { state } = useLocation();
  const { timeOfDay } = useTimeOfDay();
  // Filters live in the address bar, so "Back" keeps them.
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(FILTER_NAMES.map((name) => [name, params.get(name) ?? '']));

  // Wait for a pause in typing before searching.
  const [search, setSearch] = useState(filters.search);
  useEffect(() => {
    const timer = setTimeout(() => setSearch(filters.search), 300);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const query = routeQuery({ ...filters, search }, timeOfDay);
  const { data: routes, error, loading, reload } = useApi(
    (signal) => api.get('/routes', { params: query, signal }),
    [JSON.stringify(query)]
  );

  function changeFilter(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }

  const resetFilters = () => setParams({}, { replace: true });

  return (
    <>
      <PageHeader
        title="Explore Routes"
        description="Check what the community has reported before you head out."
      >
        <TimeOfDayToggle />
      </PageHeader>
      <SuccessMessage message={state?.message} />
      <FilterBar filters={filters} onChange={changeFilter} onReset={resetFilters} />

      {error && <ErrorMessage message={error} onRetry={reload} />}
      {!routes && loading && <LoadingState label="Loading routes…" />}

      {routes && (
        <section aria-label="Routes" aria-busy={loading}>
          <p role="status" className="mb-3 text-sm text-muted">
            {routes.length} {routes.length === 1 ? 'route' : 'routes'}
          </p>
          {routes.length === 0 ? (
            <EmptyState title="No routes match">
              <button type="button" className="btn-secondary mt-2" onClick={resetFilters}>
                Reset filters
              </button>
            </EmptyState>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {routes.map((route) => (
                <li key={route._id} className="grid">
                  <RouteCard route={route} />
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-sm text-muted">
            Reported risk reflects community reports only. It does not guarantee a route is safe.
          </p>
          <CompareTray />
        </section>
      )}
    </>
  );
}
