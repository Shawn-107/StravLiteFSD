// Add or edit one emergency contact. Uses the same checks as the server.
import { useEffect, useRef, useState } from 'react';
import api, { getErrorMessage } from '../../api.js';
import { validateContact } from '../../../../server/utils/validation.js';

const FIELDS = [
  { name: 'name', label: 'Name' },
  { name: 'relationship', label: 'Relationship' },
  { name: 'phone', label: 'Demo phone', type: 'tel', placeholder: '+91 00000 00000' },
  { name: 'email', label: 'Demo email', type: 'email', placeholder: 'name@example.com' },
];

export default function EmergencyContactForm({ contact, onSaved, onCancel }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(FIELDS.map(({ name }) => [name, contact?.[name] ?? '']))
  );
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputs = useRef({});

  // Start in the first box when the form opens.
  useEffect(() => inputs.current.name.focus(), []);

  function showErrors(found) {
    setErrors(found);
    const first = FIELDS.find(({ name }) => found[name]);
    if (first) inputs.current[first.name].focus();
  }

  async function submit(event) {
    event.preventDefault();
    setSubmitError('');
    const { fields } = validateContact(values);
    showErrors(fields);
    if (Object.keys(fields).length > 0) return;

    setBusy(true);
    try {
      if (contact) await api.patch(`/users/me/contacts/${contact._id}`, values);
      else await api.post('/users/me/contacts', values);
      onSaved(contact ? 'Contact updated.' : 'Contact added.');
    } catch (failure) {
      showErrors(failure.response?.data?.error?.fields ?? {});
      setSubmitError(getErrorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} className="card mb-3 space-y-3 p-4">
      <h3 className="font-bold">{contact ? `Edit ${contact.name}` : 'New contact'}</h3>
      <p className="text-sm text-muted">Use made-up details only. Give a phone, an email or both.</p>
      {FIELDS.map(({ name, label, type = 'text', placeholder }) => (
        <div key={name}>
          <label className="text-sm font-semibold" htmlFor={`contact-${name}`}>
            {label}
          </label>
          <input
            id={`contact-${name}`}
            ref={(element) => {
              inputs.current[name] = element;
            }}
            type={type}
            className="field mt-1"
            placeholder={placeholder}
            value={values[name]}
            aria-invalid={Boolean(errors[name])}
            aria-describedby={errors[name] ? `contact-${name}-error` : undefined}
            onChange={(event) => {
              setValues({ ...values, [name]: event.target.value });
              setErrors({ ...errors, [name]: undefined });
            }}
          />
          {errors[name] && (
            <p id={`contact-${name}-error`} className="mt-1 text-sm text-red-800">
              {errors[name]}
            </p>
          )}
        </div>
      ))}
      {submitError && (
        <p role="alert" className="text-sm text-red-800">
          {submitError}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? 'Saving…' : 'Save contact'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
