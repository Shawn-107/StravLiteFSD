// Page 2: one route, its map and the hazards reported near it.
import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Flag, Scale, ShieldAlert, ThumbsUp } from 'lucide-react';
import api, { getErrorMessage } from '../api.js';
import useApi from '../hooks/useApi.js';
import { useDemoUser } from '../context/DemoUserContext.jsx';
import { useTimeOfDay } from '../context/TimeOfDayContext.jsx';
import { useCompare } from '../context/CompareContext.jsx';
import { timeAgo } from '../utils/format.js';
import { ACTIVITIES, HAZARDS, CHECK_LABELS } from '../utils/hazardInfo.js';
import PageHeader from '../components/common/PageHeader.jsx';
import TimeOfDayToggle from '../components/common/TimeOfDayToggle.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import SuccessMessage from '../components/common/SuccessMessage.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ConfirmationDialog from '../components/common/ConfirmationDialog.jsx';
import RouteMap from '../components/routes/RouteMap.jsx';
import RiskBadge from '../components/routes/RiskBadge.jsx';
import SaveRouteButton from '../components/routes/SaveRouteButton.jsx';
import HazardCard from '../components/hazards/HazardCard.jsx';

// Most urgent first.
const STATUS_ORDER = ['active', 'disputed', 'unverified', 'outdated', 'resolved'];

export default function RouteDetails() {
  const { id } = useParams();
  const { state } = useLocation();
  const { currentUser } = useDemoUser();
  const { timeOfDay } = useTimeOfDay();
  const compare = useCompare();
  const navigate = useNavigate();
  const { data: route, error, reload } = useApi(
    (signal) => api.get(`/routes/${id}`, { params: { time: timeOfDay }, signal }),
    [id, timeOfDay]
  );

  const [selectedId, setSelectedId] = useState(null);
  const [focus, setFocus] = useState(null);
  const [message, setMessage] = useState(state?.message ?? '');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // { type, hazard }
  const cards = useRef(new Map());
  const mapSection = useRef(null);

  const backLink = (
    <Link to="/" className="mb-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold">
      <ArrowLeft className="size-4" aria-hidden="true" />
      All routes
    </Link>
  );

  if (error) {
    return (
      <>
        {backLink}
        <PageHeader title="Could not load this route" />
        <ErrorMessage message={error} onRetry={reload} />
      </>
    );
  }
  if (!route || route._id !== id) return <LoadingState label="Loading route…" />;

  // Runs a change, then reloads so risk and statuses are up to date.
  async function save(request, successText) {
    setBusy(true);
    setMessage('');
    setActionError('');
    try {
      await request();
      setMessage(successText);
      reload();
    } catch (failure) {
      setActionError(getErrorMessage(failure));
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  const sendCheck = (hazard, checkType) =>
    save(
      () => api.post(`/reports/${hazard._id}/checks`, { checkType }),
      `Thanks. You answered "${CHECK_LABELS[checkType]}".`
    );

  const sendRouteCheck = () =>
    save(
      () => api.post(`/routes/${id}/checks`, { checkType: 'no_problems' }),
      'Thanks. Your route check was saved. Existing hazard reports are not changed.'
    );

  const deleteReport = (hazard) =>
    save(() => api.delete(`/reports/${hazard._id}`), 'Your report was deleted.');

  // Marker clicked: highlight the report. On wide screens also scroll to it.
  function selectFromMap(hazardId) {
    setSelectedId(hazardId);
    if (window.matchMedia('(min-width: 1024px)').matches) {
      cards.current.get(hazardId)?.scrollIntoView({ block: 'nearest' });
    }
  }

  function openReport(hazardId) {
    setSelectedId(hazardId);
    cards.current.get(hazardId)?.focus();
  }

  function showOnMap(hazardId) {
    setSelectedId(hazardId);
    setFocus({ id: hazardId }); // a new object, so it works a second time too
    mapSection.current.scrollIntoView({ block: 'nearest' });
  }

  const hazards = [...route.hazards].sort(
    (a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)
  );
  const current = hazards.filter((hazard) => hazard.status !== 'resolved');
  const resolved = hazards.filter((hazard) => hazard.status === 'resolved');
  const { risk } = route;

  const hazardList = (list) => (
    <ul className="space-y-3">
      {list.map((hazard) => (
        <li key={hazard._id}>
          <HazardCard
            ref={(element) => {
              if (element) cards.current.set(hazard._id, element);
              else cards.current.delete(hazard._id);
            }}
            hazard={hazard}
            routeId={id}
            currentUser={currentUser}
            selected={hazard._id === selectedId}
            busy={busy}
            onShowOnMap={() => showOnMap(hazard._id)}
            onCheck={(checkType) => sendCheck(hazard, checkType)}
            onDelete={() => setConfirm({ type: 'delete', hazard })}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {backLink}
      <PageHeader title={route.name} description={`${route.location}. ${route.description}`}>
        <TimeOfDayToggle />
      </PageHeader>

      <section aria-label="Route summary" className="card mb-4 p-4">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ['Distance', `${route.distanceKm} km`],
            ['Activity', ACTIVITIES[route.activityType].label],
            ['Current hazard reports', risk.hazardCount],
            [
              'Last community check',
              risk.lastCommunityCheckAt ? timeAgo(risk.lastCommunityCheckAt) : 'None yet',
            ],
          ].map(([term, value]) => (
            <div key={term}>
              <dt className="text-xs text-muted">{term}</dt>
              <dd className="text-lg font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <RiskBadge level={risk.level} />
          <p className="text-sm text-muted">
            {risk.reason}
            {risk.outdatedCount > 0 && ` Outdated reports: ${risk.outdatedCount}.`} This is not a
            guarantee of safety.
          </p>
        </div>
      </section>

      <div className="mb-4 flex flex-wrap gap-2">
        <Link to={`/report?route=${id}`} className="btn-primary">
          <Flag className="size-4" aria-hidden="true" />
          Report a Danger
        </Link>
        <button
          type="button"
          className="btn-secondary"
          disabled={busy || !currentUser}
          onClick={() => setConfirm({ type: 'route-check' })}
        >
          <ThumbsUp className="size-4" aria-hidden="true" />
          No Problems Seen
        </button>
        <SaveRouteButton routeId={id} routeName={route.name} />
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            compare.add(id);
            navigate('/compare');
          }}
        >
          <Scale className="size-4" aria-hidden="true" />
          Compare Route
        </button>
        <Link to={`/activity?route=${id}`} className="btn-secondary">
          <ShieldAlert className="size-4" aria-hidden="true" />
          Start Safety Mode
        </Link>
      </div>

      <SuccessMessage message={message} />
      {actionError && <ErrorMessage message={actionError} />}

      <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <div ref={mapSection} className="scroll-mt-20 lg:sticky lg:top-20">
          <RouteMap
            route={route}
            hazards={current}
            selectedId={selectedId}
            focus={focus}
            onSelectHazard={selectFromMap}
            onOpenReport={openReport}
            className="card h-96 overflow-hidden lg:h-[70vh]"
          />
        </div>

        <section aria-labelledby="hazards-heading">
          <h2 id="hazards-heading" className="mb-3 text-lg font-bold">
            Hazard reports
          </h2>
          {current.length > 0 ? (
            hazardList(current)
          ) : (
            <EmptyState title="No current hazard reports">
              That does not mean the route is safe. Add a report or a route check if you have been
              there.
            </EmptyState>
          )}
          {resolved.length > 0 && (
            <>
              <h2 className="mt-6 mb-3 text-lg font-bold">Resolved</h2>
              {hazardList(resolved)}
            </>
          )}
        </section>
      </div>

      <ConfirmationDialog
        open={confirm?.type === 'route-check'}
        title="No problems seen?"
        message="Only confirm if you checked this route yourself just now. This does not clear any hazard report."
        confirmLabel="I checked it"
        busy={busy}
        onConfirm={sendRouteCheck}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmationDialog
        open={confirm?.type === 'delete'}
        title="Delete this report?"
        message={
          confirm?.hazard
            ? `The ${HAZARDS[confirm.hazard.hazardType].label.toLowerCase()} report and its history will be removed.`
            : ''
        }
        confirmLabel="Delete report"
        danger
        busy={busy}
        onConfirm={() => deleteReport(confirm.hazard)}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}
