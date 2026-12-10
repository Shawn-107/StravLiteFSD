import { useState } from 'react';
import { Link } from 'react-router';
import { TriangleAlert, Siren } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { getErrorMessage } from '../../api.js';
import LoadingState from '../common/LoadingState.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import { timeAgo } from '../../utils/format.js';

export default function NotificationPanel() {
  const { alerts, error, reload, markRead, remove } = useNotifications();
  const [actionError, setActionError] = useState('');

  const run = (action) => action.catch((failure) => setActionError(getErrorMessage(failure)));

  if (error) return <ErrorMessage message={error} onRetry={reload} />;
  if (!alerts) return <LoadingState label="Loading notifications…" />;

  return (
    <>
      {actionError && <ErrorMessage message={actionError} />}
      {alerts.length === 0 && <p className="card p-4 text-sm text-muted">No notifications.</p>}
      <ul className="space-y-3">
        {alerts.map((alert) => {
          const emergency = alert.type === 'emergency';
          const Icon = emergency ? Siren : TriangleAlert;
          return (
            <li
              key={alert._id}
              className={`card p-4 ${alert.isRead ? '' : 'border-l-4 border-l-brand'}`}
            >
              <div className="flex items-start gap-3">
                <Icon
                  className={`mt-0.5 size-5 shrink-0 ${emergency ? 'text-red-700' : 'text-amber-700'}`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h3 className="font-bold">{alert.title}</h3>
                  <p className="text-sm">{alert.message}</p>
                  <p className="mt-1 text-xs text-muted">
                    {emergency ? 'Simulated group alert' : 'Hazard alert'} · {timeAgo(alert.createdAt)}{' '}
                    · {alert.isRead ? 'Read' : 'Unread'}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {alert.routeIds.map((route) => (
                  <Link
                    key={route._id}
                    to={`/routes/${route._id}`}
                    className="btn-secondary"
                    onClick={() => !alert.isRead && run(markRead(alert))}
                  >
                    Open {route.name}
                  </Link>
                ))}
                {!alert.isRead && (
                  <button type="button" className="btn-secondary" onClick={() => run(markRead(alert))}>
                    Mark as read
                  </button>
                )}
                <button type="button" className="btn-secondary" onClick={() => run(remove(alert))}>
                  Delete<span className="sr-only">: {alert.title}</span>
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
