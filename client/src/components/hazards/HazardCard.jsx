import { Link } from 'react-router';
import { Map as MapIcon, Pencil, Trash2 } from 'lucide-react';
import HazardStatusBadge from './HazardStatusBadge.jsx';
import ConfirmButtons from './ConfirmButtons.jsx';
import { HAZARDS, CHECK_LABELS } from '../../utils/hazardInfo.js';
import { timeAgo } from '../../utils/format.js';

export default function HazardCard({
  ref,
  hazard,
  routeId,
  currentUser,
  selected,
  busy,
  onShowOnMap,
  onCheck,
  onDelete,
}) {
  const { label, Icon } = HAZARDS[hazard.hazardType];
  const [longitude, latitude] = hazard.location.coordinates;
  const isOwner = currentUser?._id === hazard.createdBy._id;
  const myCheck = hazard.history.find(
    (check) => check.user?._id === currentUser?._id && !check.invalidated
  );

  return (
    <article
      ref={ref}
      tabIndex={-1}
      className={`card scroll-mt-20 p-4 ${selected ? 'border-brand ring-2 ring-brand' : ''}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-bold">
          <Icon className="size-5" aria-hidden="true" />
          {label}
        </h3>
        <HazardStatusBadge status={hazard.status} />
      </div>

      {hazard.isDemo && <p className="badge mt-2 bg-gray-100 text-gray-700">Demo data</p>}
      {!hazard.affectsRisk && (
        <p className="mt-2 text-sm text-muted">Daytime: shown for information only.</p>
      )}
      {hazard.description && <p className="mt-2 text-sm">{hazard.description}</p>}

      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted">Location</dt>
        <dd className="tabular-nums">
          {latitude.toFixed(5)}, {longitude.toFixed(5)}
        </dd>
        <dt className="text-muted">Reported</dt>
        <dd>
          {timeAgo(hazard.createdAt)} by {hazard.createdBy.name}
        </dd>
        <dt className="text-muted">Last verified</dt>
        <dd>{hazard.lastVerifiedAt ? timeAgo(hazard.lastVerifiedAt) : 'Not yet'}</dd>
        <dt className="text-muted">Answers</dt>
        <dd>
          {hazard.confirmations.stillThere} still there, {hazard.confirmations.cleared} cleared
        </dd>
        {hazard.status === 'outdated' && (
          <>
            <dt className="text-muted">Expired</dt>
            <dd>{timeAgo(hazard.validUntil)}. This does not mean it has cleared.</dd>
          </>
        )}
      </dl>

      {hazard.history.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="min-h-11 cursor-pointer content-center font-semibold">
            History ({hazard.history.length})
          </summary>
          <ul className="space-y-1 text-muted">
            {hazard.history.map((check) => (
              <li key={check._id}>
                {check.user?.name}: {CHECK_LABELS[check.checkType]}, {timeAgo(check.createdAt)}
                {check.invalidated && ' (no longer counts: the report was changed)'}
              </li>
            ))}
          </ul>
        </details>
      )}

      {myCheck && !isOwner && (
        <p className="mt-2 text-sm text-muted">
          Your last answer: {CHECK_LABELS[myCheck.checkType]}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {isOwner ? (
          <>
            <Link to={`/report?edit=${hazard._id}&route=${routeId}`} className="btn-secondary">
              <Pencil className="size-4" aria-hidden="true" />
              Edit
            </Link>
            <button type="button" className="btn-secondary" disabled={busy} onClick={onDelete}>
              <Trash2 className="size-4" aria-hidden="true" />
              Delete
            </button>
          </>
        ) : (
          <ConfirmButtons disabled={busy || !currentUser} onCheck={onCheck} />
        )}
        {hazard.status !== 'resolved' && (
          <button type="button" className="btn-secondary" onClick={onShowOnMap}>
            <MapIcon className="size-4" aria-hidden="true" />
            Show on map
          </button>
        )}
      </div>
    </article>
  );
}
