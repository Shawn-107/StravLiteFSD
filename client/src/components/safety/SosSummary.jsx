// What the simulated SOS recorded.
import { useEffect, useRef } from 'react';
import { Siren } from 'lucide-react';

export default function SosSummary({ incident, onDone }) {
  const [longitude, latitude] = incident.location.coordinates;
  const { contactRecipients, groupRecipients } = incident;
  const title = useRef(null);
  // The warning screen has just closed, so move keyboard focus here.
  useEffect(() => title.current.focus(), []);

  return (
    <section aria-labelledby="sos-title" className="card border-2 border-red-700 p-5">
      <h2 ref={title} tabIndex={-1} id="sos-title" className="flex items-center gap-2 text-2xl font-extrabold text-red-800">
        <Siren className="size-7" aria-hidden="true" />
        SIMULATED SOS SENT
      </h2>
      <p className="mt-2 text-sm">
        This is a demonstration. No call, SMS, email or message was sent, and no emergency service
        was contacted.
      </p>
      <p className="mt-2 text-sm text-muted">
        {new Date(incident.simulatedSentAt).toLocaleString()} · sample location{' '}
        {latitude.toFixed(5)}, {longitude.toFixed(5)}
      </p>

      <h3 className="mt-4 font-bold">Emergency contacts it would have gone to</h3>
      {contactRecipients.length ? (
        <ul className="mt-1 list-disc pl-5 text-sm">
          {contactRecipients.map((contact) => (
            <li key={`${contact.name}-${contact.phone}-${contact.email}`}>
              {contact.name} ({contact.relationship}) {contact.phone || contact.email}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">None saved. Add one on your Profile.</p>
      )}

      <h3 className="mt-4 font-bold">Group members alerted inside the app</h3>
      {groupRecipients.length ? (
        <ul className="mt-1 list-disc pl-5 text-sm">
          {groupRecipients.map((member) => (
            <li key={member._id}>{member.name}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">You are not in a group with other members.</p>
      )}

      <button type="button" className="btn-primary mt-5" onClick={onDone}>
        Back to Safety Mode
      </button>
    </section>
  );
}
