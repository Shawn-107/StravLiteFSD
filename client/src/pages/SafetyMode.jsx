// Page 6: Safety Mode with the simulated crash and SOS.
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import { ShieldCheck, Siren } from 'lucide-react';
import api, { asUser, getErrorMessage } from '../api.js';
import useApi from '../hooks/useApi.js';
import { useDemoUser } from '../context/DemoUserContext.jsx';
import { useProfile } from '../context/ProfileContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { createAlarm } from '../utils/alarm.js';
import { secondsLeft } from '../utils/countdown.js';
import { ACTIVITIES } from '../utils/hazardInfo.js';
import { TILES, BENGALURU, pickIcon } from '../components/routes/mapSetup.js';
import RouteMap from '../components/routes/RouteMap.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import SuccessMessage from '../components/common/SuccessMessage.jsx';
import EmergencyCountdown from '../components/safety/EmergencyCountdown.jsx';
import SosSummary from '../components/safety/SosSummary.jsx';

// Remembers an unfinished countdown if the page is reloaded.
const storageKey = (userId) => `stravlite.incident.${userId}`;

export default function SafetyMode() {
  const { currentUser, error, reload } = useDemoUser();
  useEffect(() => {
    document.title = 'Safety Mode · StravLite';
  }, []);

  if (error) {
    return (
      <>
        <PageHeader title="Safety Mode" />
        <ErrorMessage message={error} onRetry={reload} />
      </>
    );
  }
  // A different demo user gets a completely fresh page.
  return currentUser ? (
    <Safety key={currentUser._id} userId={currentUser._id} />
  ) : (
    <LoadingState />
  );
}

function Safety({ userId }) {
  const [params, setParams] = useSearchParams();
  const routeId = params.get('route') ?? '';
  const { profile } = useProfile();
  const notifications = useNotifications();

  const routes = useApi((signal) => api.get('/routes', { signal }), []);
  const route = routes.data?.find((item) => item._id === routeId);
  const group = useApi(
    (signal) =>
      profile?.groupId
        ? api.get(`/groups/${profile.groupId}`, { headers: asUser(userId), signal })
        : Promise.resolve(null),
    [profile?.groupId]
  );

  const [countdown, setCountdown] = useState(null); // { id, endsAt }
  const [status, setStatus] = useState('counting');
  const [sent, setSent] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);
  const alarm = useRef(null);

  const silence = () => {
    alarm.current?.stop();
    alarm.current = null;
  };
  // Stop any sound if the user leaves the page.
  useEffect(() => silence, []);

  function finish() {
    silence();
    sessionStorage.removeItem(storageKey(userId));
    setCountdown(null);
    setError('');
  }

  // Shows whatever state the server says the incident is in.
  function show(incident) {
    if (incident.status === 'pending') {
      sessionStorage.setItem(storageKey(userId), incident._id);
      setStatus('counting');
      setCountdown({ id: incident._id, endsAt: Date.now() + incident.remainingMs });
      return;
    }
    finish();
    if (incident.status === 'sos_sent') setSent(incident);
    else setMessage('Alert cancelled. No SOS was sent.');
    notifications.reload();
  }

  // Resume a countdown that was running before a reload.
  useEffect(() => {
    const id = sessionStorage.getItem(storageKey(userId));
    if (!id) return;
    api
      .get(`/incidents/${id}`, { headers: asUser(userId) })
      .then((incident) => {
        if (incident.status === 'pending') show(incident);
        else sessionStorage.removeItem(storageKey(userId));
      })
      .catch(() => sessionStorage.removeItem(storageKey(userId)));
  }, []);

  async function simulateCrash() {
    setStarting(true);
    setError('');
    setMessage('');
    setSent(null);
    silence();
    alarm.current = createAlarm(); // must start directly from the click
    try {
      show(await api.post('/incidents', route ? { routeId: route._id } : {}));
    } catch (failure) {
      silence();
      setError(getErrorMessage(failure));
    } finally {
      setStarting(false);
    }
  }

  // "cancelled" or "sos_sent". The server allows only one of them.
  async function end(newStatus) {
    silence();
    setError('');
    setStatus(newStatus === 'cancelled' ? 'cancelling' : 'sending');
    try {
      show(await api.patch(`/incidents/${countdown.id}`, { status: newStatus }));
    } catch (failure) {
      setError(getErrorMessage(failure));
      // The incident may already be finished, so ask the server.
      const latest = await api.get(`/incidents/${countdown.id}`).catch(() => null);
      if (latest && latest.status !== 'pending') show(latest);
      else if (secondsLeft(countdown.endsAt) > 0) {
        // Not cancelled and time remains, so keep warning and counting.
        alarm.current = createAlarm();
        setStatus('counting');
      } else setStatus('send-failed');
    }
  }

  const activity = route?.activityType ?? profile?.preferredActivity;
  const stats = [
    ['Activity', activity ? ACTIVITIES[activity].label : '…'],
    ['Emergency contacts', profile ? profile.emergencyContacts.length : '…'],
    [
      'Safety group',
      group.data ? `${group.data.name}, ${group.data.members.length} members` : 'Not in a group',
    ],
  ];

  // A dark, single-column screen, so it reads differently from the rest of the app.
  const ready = (
    <section
      aria-labelledby="safety-title"
      className="overflow-hidden rounded-2xl bg-ink text-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <h1 id="safety-title" className="text-xl font-extrabold">
          Safety Mode
        </h1>
        <p className="badge bg-green-50 text-green-800">
          <ShieldCheck className="size-4" aria-hidden="true" />
          Ready (simulation)
        </p>
      </div>

      {route ? (
        <RouteMap route={route} className="h-44 sm:h-80" />
      ) : (
        <div role="group" aria-label="Map of the sample location" className="isolate h-44 sm:h-80">
          <MapContainer center={BENGALURU} zoom={15} className="h-full w-full">
            <TileLayer {...TILES} />
            <Marker position={BENGALURU} icon={pickIcon} alt="Sample location" />
          </MapContainer>
        </div>
      )}

      <dl className="grid grid-cols-3 gap-2 px-4 py-3 text-center">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-gray-300">{label}</dt>
            <dd className="text-sm font-bold break-words">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="space-y-4 px-4 pb-4">
        <button
          type="button"
          className="btn-danger min-h-16 w-full text-lg"
          disabled={starting || Boolean(countdown)}
          onClick={simulateCrash}
        >
          <Siren className="size-6" aria-hidden="true" />
          {starting ? 'Starting…' : 'Simulate Crash'}
        </button>
        {group.error && <ErrorMessage message={group.error} onRetry={group.reload} />}

        <label className="block text-sm font-semibold">
          Route
          <select
            className="field mt-1 font-normal text-ink"
            value={routeId}
            onChange={(event) =>
              setParams(event.target.value ? { route: event.target.value } : {}, {
                replace: true,
              })
            }
          >
            <option value="">No route selected</option>
            {routes.data?.map((item) => (
              <option key={item._id} value={item._id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <Link to="/profile" className="inline-flex min-h-11 items-center text-sm underline">
          Manage contacts and group
        </Link>
        <p className="text-sm text-gray-300">
          Everything here is simulated. This web page cannot detect a real crash or run in the
          background, and it never contacts anyone. Locations are samples, not your real position.
        </p>
      </div>
    </section>
  );

  return (
    <div className="mx-auto max-w-xl">
      <SuccessMessage message={message} />
      {error && !countdown && <ErrorMessage message={error} />}

      {sent ? (
        <>
          <PageHeader title="Safety Mode" />
          <SosSummary incident={sent} onDone={() => setSent(null)} />
        </>
      ) : (
        ready
      )}

      {countdown && (
        <EmergencyCountdown
          key={countdown.id}
          endsAt={countdown.endsAt}
          status={status}
          error={error}
          onOk={() => end('cancelled')}
          onExpire={() => end('sos_sent')}
          onRetrySend={() => end('sos_sent')}
        />
      )}
    </div>
  );
}
