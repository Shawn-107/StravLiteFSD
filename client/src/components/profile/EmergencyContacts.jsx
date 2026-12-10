// List, add, edit and remove emergency contacts.
import { useState } from 'react';
import api, { getErrorMessage } from '../../api.js';
import EmergencyContactForm from './EmergencyContactForm.jsx';
import SuccessMessage from '../common/SuccessMessage.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import ConfirmationDialog from '../common/ConfirmationDialog.jsx';

export default function EmergencyContacts({ contacts, onChange }) {
  const [editing, setEditing] = useState(null); // 'new', a contact, or null
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function saved(text) {
    setEditing(null);
    setMessage(text);
    onChange();
  }

  async function remove() {
    setBusy(true);
    setError('');
    try {
      await api.delete(`/users/me/contacts/${removing._id}`);
      saved('Contact removed.');
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally {
      setBusy(false);
      setRemoving(null);
    }
  }

  function open(next) {
    setMessage('');
    setEditing(next);
  }

  return (
    <>
      <SuccessMessage message={message} />
      {error && <ErrorMessage message={error} />}

      {editing && (
        <EmergencyContactForm
          key={editing._id ?? 'new'}
          contact={editing === 'new' ? null : editing}
          onSaved={saved}
          onCancel={() => setEditing(null)}
        />
      )}

      {contacts.length === 0 && (
        <p className="card p-4 text-sm text-muted">No emergency contacts yet.</p>
      )}
      <ul className="space-y-3">
        {contacts.map((contact) => (
          <li key={contact._id} className="card p-4">
            <h3 className="font-bold">{contact.name}</h3>
            <p className="text-sm break-words text-muted">
              {[contact.relationship, contact.phone, contact.email].filter(Boolean).join(' · ')}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-secondary" onClick={() => open(contact)}>
                Edit<span className="sr-only">: {contact.name}</span>
              </button>
              <button type="button" className="btn-secondary" onClick={() => setRemoving(contact)}>
                Remove<span className="sr-only">: {contact.name}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>

      {!editing && (
        <button type="button" className="btn-primary mt-3" onClick={() => open('new')}>
          Add contact
        </button>
      )}

      <ConfirmationDialog
        open={Boolean(removing)}
        title="Remove this contact?"
        message={removing ? `${removing.name} will be removed from your emergency contacts.` : ''}
        confirmLabel="Remove contact"
        danger
        busy={busy}
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      />
    </>
  );
}
