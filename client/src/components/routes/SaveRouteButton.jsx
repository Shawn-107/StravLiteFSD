// Saves or removes a route for the selected demo user.
import { useState } from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useProfile } from '../../context/ProfileContext.jsx';
import { getErrorMessage } from '../../api.js';

export default function SaveRouteButton({ routeId, routeName, compact = false }) {
  const { profile, savedIds, toggleSaved } = useProfile();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const saved = savedIds.includes(routeId);
  const Icon = saved ? BookmarkCheck : Bookmark;

  async function click() {
    setBusy(true);
    setError('');
    try {
      await toggleSaved(routeId);
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  const label = compact ? (saved ? 'Saved' : 'Save') : saved ? 'Remove Saved Route' : 'Save Route';

  return (
    <span className="grid">
      <button
        type="button"
        className="btn-secondary"
        disabled={busy || !profile}
        aria-pressed={compact ? saved : undefined}
        onClick={click}
      >
        <Icon className={`size-4 ${saved ? 'text-action' : ''}`} aria-hidden="true" />
        {label}
        <span className="sr-only">: {routeName}</span>
      </button>
      {error && (
        <span role="alert" className="mt-1 text-xs text-red-800">
          {error}
        </span>
      )}
    </span>
  );
}
