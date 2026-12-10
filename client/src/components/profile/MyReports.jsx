// The user's own reports, with edit and delete.
import { useState } from 'react';
import { Link } from 'react-router';
import api, { asUser, getErrorMessage } from '../../api.js';
import useApi from '../../hooks/useApi.js';
import HazardStatusBadge from '../hazards/HazardStatusBadge.jsx';
import LoadingState from '../common/LoadingState.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import SuccessMessage from '../common/SuccessMessage.jsx';
import ConfirmationDialog from '../common/ConfirmationDialog.jsx';
import { HAZARDS } from '../../utils/hazardInfo.js';
import { timeAgo } from '../../utils/format.js';

export default function MyReports({ userId, onChange }) {
  const { data, error, reload } = useApi(
    async (signal) => ({
      userId,
      reports: await api.get('/reports', { params: { userId }, headers: asUser(userId), signal }),
    }),
    [userId]
  );
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');

  async function remove() {
    setBusy(true);
    setActionError('');
    try {
      await api.delete(`/reports/${deleting._id}`);
      setMessage('Your report was deleted.');
      reload();
      onChange();
    } catch (failure) {
      setActionError(getErrorMessage(failure));
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  }

  if (error) return <ErrorMessage message={error} onRetry={reload} />;
  const reports = data?.userId === userId ? data.reports : null;
  if (!reports) return <LoadingState label="Loading your reports…" />;

  return (
    <>
      <SuccessMessage message={message} />
      {actionError && <ErrorMessage message={actionError} />}
      {reports.length === 0 && (
        <p className="card p-4 text-sm text-muted">You have not reported any hazards.</p>
      )}
      <ul className="space-y-3">
        {reports.map((report) => (
          <li key={report._id} className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold">{HAZARDS[report.hazardType].label}</h3>
              <HazardStatusBadge status={report.status} />
            </div>
            <p className="mt-1 text-sm text-muted">
              Reported {timeAgo(report.createdAt)}
              {report.description && `. ${report.description}`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link to={`/report?edit=${report._id}&from=profile`} className="btn-secondary">
                Edit<span className="sr-only">: {HAZARDS[report.hazardType].label}</span>
              </Link>
              <button type="button" className="btn-secondary" onClick={() => setDeleting(report)}>
                Delete<span className="sr-only">: {HAZARDS[report.hazardType].label}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmationDialog
        open={Boolean(deleting)}
        title="Delete this report?"
        message="The report and its history will be removed."
        confirmLabel="Delete report"
        danger
        busy={busy}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
