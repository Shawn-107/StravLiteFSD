// The red warning screen with the countdown and the "I Am OK" button.
import { useEffect, useRef, useState } from 'react';
import { Siren } from 'lucide-react';
import { secondsLeft } from '../../utils/countdown.js';

// Times worth reading aloud to screen reader users.
const ANNOUNCE = [20, 10, 5];

export default function EmergencyCountdown({ endsAt, status, error, onOk, onExpire, onRetrySend }) {
  const [seconds, setSeconds] = useState(() => secondsLeft(endsAt));
  const [announcement, setAnnouncement] = useState('');
  const dialog = useRef(null);
  const okButton = useRef(null);
  const expired = useRef(false);

  useEffect(() => {
    dialog.current.showModal();
    okButton.current?.focus();
  }, []);

  // Stops ticking once the user has answered; cleared when the screen closes.
  useEffect(() => {
    if (status !== 'counting') return;

    const tick = () => {
      const left = secondsLeft(endsAt);
      setSeconds(left);
      if (ANNOUNCE.includes(left)) setAnnouncement(`${left} seconds left`);
      if (left === 0 && !expired.current) {
        expired.current = true;
        onExpire();
      }
    };
    tick();
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, [endsAt, status]);

  return (
    <dialog
      ref={dialog}
      role="alertdialog"
      aria-labelledby="emergency-title"
      aria-describedby="emergency-text"
      // Escape must not dismiss an emergency warning by accident.
      onCancel={(event) => event.preventDefault()}
      onClose={() => dialog.current?.isConnected && dialog.current.showModal()}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-auto bg-red-800 p-6 text-center text-white"
    >
      <div className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center gap-5">
        <Siren className="size-14" aria-hidden="true" />
        <h2 id="emergency-title" className="text-2xl font-extrabold uppercase">
          Simulated crash detected
        </h2>
        <p role="timer" className="text-8xl font-extrabold tabular-nums">
          {seconds}
        </p>
        <p className="sr-only" aria-live="assertive">
          {announcement}
        </p>
        <p id="emergency-text">
          If the countdown reaches zero, a simulated SOS is recorded and your demo group is notified
          inside the app. Nobody is really contacted.
        </p>

        {error && (
          <p role="alert" className="rounded-md bg-white p-3 text-sm font-semibold text-red-900">
            {error}
          </p>
        )}

        {status === 'send-failed' ? (
          <button
            type="button"
            className="btn min-h-16 w-full border-transparent bg-white text-lg text-red-900"
            onClick={onRetrySend}
          >
            Try sending again
          </button>
        ) : null}
        <button
          ref={okButton}
          type="button"
          className="btn min-h-20 w-full border-transparent bg-white text-2xl text-red-900 hover:bg-red-50"
          disabled={status === 'cancelling' || status === 'sending'}
          onClick={onOk}
        >
          {status === 'cancelling' ? 'Cancelling…' : status === 'sending' ? 'Sending…' : 'I Am OK'}
        </button>
      </div>
    </dialog>
  );
}
