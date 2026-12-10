// Page 3: create a report, or edit one with /report?edit=ID.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import api, { getErrorMessage } from '../api.js';
import useApi from '../hooks/useApi.js';
import { useDemoUser } from '../context/DemoUserContext.jsx';
import {
  validateReportForm,
  firstInvalidField,
  parseCoordinate,
  toReportBody,
} from '../utils/reportForm.js';
import { metresFromRoute } from '../utils/snapToRoute.js';
import { HAZARDS } from '../utils/hazardInfo.js';
import { DESCRIPTION_MAX_LENGTH, PROXIMITY_METRES } from '../../../server/config/hazards.js';
import PageHeader from '../components/common/PageHeader.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ConfirmationDialog from '../components/common/ConfirmationDialog.jsx';
import LocationPicker from '../components/hazards/LocationPicker.jsx';

const EMPTY_FORM = {
  latitude: '',
  longitude: '',
  hazardType: '',
  description: '',
  observed: false,
};

// The server's field names, translated to the form's.
const SERVER_FIELDS = { personallyObserved: 'observed' };

function FieldError({ id, message }) {
  return message ? (
    <p id={id} className="mt-1 text-sm text-red-800">
      {message}
    </p>
  ) : null;
}

export default function ReportDanger() {
  const [params] = useSearchParams();
  const editId = params.get('edit');
  const routeId = params.get('route');
  const navigate = useNavigate();
  const { currentUser } = useDemoUser();

  const routes = useApi((signal) => api.get('/routes', { signal }), []);
  const existing = useApi(
    (signal) =>
      editId
        ? api.get('/reports', { params: { reportId: editId }, signal })
        : Promise.resolve([]),
    [editId]
  );
  const report = existing.data?.[0];

  // The route the user was on. The pin snaps to it.
  const [tripRouteId, setTripRouteId] = useState(routeId ?? '');
  const [values, setValues] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Used to move the cursor to the first field that needs fixing.
  const latitudeRef = useRef(null);
  const fieldRefs = {
    location: latitudeRef,
    latitude: latitudeRef,
    longitude: useRef(null),
    hazardType: useRef(null),
    description: useRef(null),
    observed: useRef(null),
  };

  // Fill the form with the report being edited.
  useEffect(() => {
    if (!report) return;
    const [longitude, latitude] = report.location.coordinates;
    setValues({
      // String() keeps every digit, so an untouched location is not "changed".
      latitude: String(latitude),
      longitude: String(longitude),
      hazardType: report.hazardType,
      description: report.description,
      observed: false,
    });
  }, [report?._id]);

  const set = (name, value) => {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({
      ...previous,
      [name]: undefined,
      ...((name === 'latitude' || name === 'longitude') && { location: undefined }),
    }));
  };

  const pick = (latitude, longitude) => {
    set('latitude', latitude.toFixed(6));
    set('longitude', longitude.toFixed(6));
  };

  const latitude = parseCoordinate(values.latitude, 90);
  const longitude = parseCoordinate(values.longitude, 180);
  const position = latitude !== null && longitude !== null ? [latitude, longitude] : null;
  const backTo = routeId
    ? `/routes/${routeId}`
    : params.get('from') === 'profile'
      ? '/profile'
      : '/';

  const tripRoute = routes.data?.find((route) => route._id === tripRouteId);
  let pinNote = 'Choose the route you were on, and a tap near it will snap the pin to the line.';
  if (tripRoute) pinNote = `Tap near the line of ${tripRoute.name} to drop a pin on it.`;
  if (position) {
    const metres = tripRoute
      ? metresFromRoute([longitude, latitude], tripRoute.geometry.coordinates)
      : null;
    if (metres === null) pinNote = 'Pin placed.';
    else if (metres <= PROXIMITY_METRES) pinNote = `Pin is on ${tripRoute.name}.`;
    else {
      pinNote = `Pin is about ${Math.round(metres)} m from ${tripRoute.name}. A report only shows on routes within ${PROXIMITY_METRES} m.`;
    }
  }

  function showErrors(found) {
    setErrors(found);
    const first = firstInvalidField(found);
    if (first) fieldRefs[first].current.focus();
  }

  async function submit(event) {
    event.preventDefault();
    setSubmitError('');
    const found = validateReportForm(values);
    showErrors(found);
    if (firstInvalidField(found)) return;

    setBusy(true);
    try {
      const body = toReportBody(values);
      const saved = editId
        ? await api.patch(`/reports/${editId}`, body)
        : await api.post('/reports', body);

      // Go back to a route that actually shows this report.
      const target =
        saved.affectedRoutes.find((route) => route._id === routeId) ?? saved.affectedRoutes[0];
      const names = saved.affectedRoutes.map((route) => route.name).join(', ');
      const done = editId ? 'Changes saved.' : 'Report submitted.';
      navigate(target ? `/routes/${target._id}` : backTo, {
        state: {
          message: target
            ? `${done} It is within 50 m of: ${names}.`
            : `${done} It is not within 50 m of any listed route, so no route shows it.`,
        },
      });
    } catch (failure) {
      const fields = failure.response?.data?.error?.fields ?? {};
      showErrors(
        Object.fromEntries(
          Object.entries(fields).map(([name, text]) => [SERVER_FIELDS[name] ?? name, text])
        )
      );
      setSubmitError(getErrorMessage(failure));
      setBusy(false);
    }
  }

  async function deleteReport() {
    setBusy(true);
    try {
      await api.delete(`/reports/${editId}`);
      navigate(backTo, { state: { message: 'Your report was deleted.' } });
    } catch (failure) {
      setSubmitError(getErrorMessage(failure));
      setConfirmDelete(false);
      setBusy(false);
    }
  }

  const header = (
    <PageHeader
      title={editId ? 'Edit report' : 'Report a Danger'}
      description={
        editId
          ? 'Changing the category or location removes earlier verifications.'
          : 'Report only what you have seen yourself. Click the map to mark the exact spot.'
      }
    />
  );

  if (editId) {
    if (existing.error) {
      return (
        <>
          {header}
          <ErrorMessage message={existing.error} onRetry={existing.reload} />
        </>
      );
    }
    if (existing.loading || !currentUser) return <LoadingState label="Loading report…" />;
    if (!report || report.createdBy._id !== currentUser._id) {
      return (
        <>
          {header}
          <EmptyState title={report ? 'This is not your report' : 'Report not found'}>
            {report && <p>Only {report.createdBy.name} can edit or delete it.</p>}
            <Link to={backTo} className="btn-secondary mt-3">
              Go back
            </Link>
          </EmptyState>
        </>
      );
    }
  }

  const describedBy = (name) => (errors[name] ? `${name}-error` : undefined);
  const isCoordinate = (name) => Boolean(errors[name] || errors.location);

  return (
    <>
      {header}
      <form noValidate onSubmit={submit} className="card mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
        <fieldset>
          <legend className="font-bold">Location</legend>
          <label className="mt-2 mb-3 block text-sm font-semibold">
            Which route were you on?
            <select
              className="field mt-1 font-normal"
              value={tripRouteId}
              onChange={(event) => setTripRouteId(event.target.value)}
            >
              <option value="">Not on a listed route</option>
              {routes.data?.map((route) => (
                <option key={route._id} value={route._id}>
                  {route.name}
                </option>
              ))}
            </select>
          </label>
          {routes.error && <ErrorMessage message={routes.error} onRetry={routes.reload} />}
          {routes.loading && !routes.data ? (
            <LoadingState label="Loading map…" />
          ) : (
            <LocationPicker
              routes={routes.data ?? []}
              routeId={tripRouteId}
              position={position}
              onPick={pick}
            />
          )}
          <p role="status" className="mt-2 text-sm text-muted">
            {pinNote}
          </p>
          <FieldError id="location-error" message={errors.location} />
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {['latitude', 'longitude'].map((name) => (
              <div key={name}>
                <label className="text-sm font-semibold capitalize" htmlFor={name}>
                  {name}
                </label>
                <input
                  id={name}
                  ref={name === 'latitude' ? latitudeRef : fieldRefs.longitude}
                  className="field mt-1"
                  inputMode="decimal"
                  value={values[name]}
                  aria-invalid={isCoordinate(name)}
                  aria-describedby={describedBy('location') ?? describedBy(name)}
                  onChange={(event) => set(name, event.target.value)}
                />
                <FieldError id={`${name}-error`} message={errors[name]} />
              </div>
            ))}
          </div>
        </fieldset>

        <fieldset aria-describedby={describedBy('hazardType')}>
          <legend className="mb-2 font-bold">Hazard category</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries(HAZARDS).map(([key, { label, Icon }], index) => (
              <label
                key={key}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-control px-3 text-sm font-semibold has-checked:border-action has-checked:bg-orange-50 has-focus-visible:outline-3 has-focus-visible:outline-blue-600"
              >
                <input
                  type="radio"
                  name="hazardType"
                  ref={index === 0 ? fieldRefs.hazardType : undefined}
                  className="size-4 accent-action"
                  checked={values.hazardType === key}
                  onChange={() => set('hazardType', key)}
                />
                <Icon className="size-5" aria-hidden="true" />
                {label}
              </label>
            ))}
          </div>
          <FieldError id="hazardType-error" message={errors.hazardType} />
        </fieldset>

        <div>
          <label className="font-bold" htmlFor="description">
            Description <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id="description"
            ref={fieldRefs.description}
            rows={3}
            className="field mt-1 py-2"
            value={values.description}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={describedBy('description')}
            onChange={(event) => set('description', event.target.value)}
          />
          <p className="text-right text-xs text-muted tabular-nums">
            {values.description.length}/{DESCRIPTION_MAX_LENGTH}
          </p>
          <FieldError id="description-error" message={errors.description} />
        </div>

        <div>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              ref={fieldRefs.observed}
              className="size-5 accent-action"
              checked={values.observed}
              aria-invalid={Boolean(errors.observed)}
              aria-describedby={describedBy('observed')}
              onChange={(event) => set('observed', event.target.checked)}
            />
            I saw this hazard myself.
          </label>
          <FieldError id="observed-error" message={errors.observed} />
        </div>

        {submitError && <ErrorMessage message={submitError} />}

        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn-primary" disabled={busy || !currentUser}>
            {busy ? 'Saving…' : editId ? 'Save changes' : 'Submit report'}
          </button>
          <Link to={backTo} className="btn-secondary">
            Cancel
          </Link>
          {editId && (
            <button
              type="button"
              className="btn-secondary ml-auto"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              Delete report
            </button>
          )}
        </div>
      </form>

      <ConfirmationDialog
        open={confirmDelete}
        title="Delete this report?"
        message="The report and its history will be removed."
        confirmLabel="Delete report"
        danger
        busy={busy}
        onConfirm={deleteReport}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}
