// View, create or change the demo safety group.
import { useState } from 'react';
import api, { asUser, getErrorMessage } from '../../api.js';
import useApi from '../../hooks/useApi.js';
import { useDemoUser } from '../../context/DemoUserContext.jsx';
import LoadingState from '../common/LoadingState.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import SuccessMessage from '../common/SuccessMessage.jsx';

function GroupForm({ group, userId, onSaved, onCancel }) {
  const { users } = useDemoUser();
  const [name, setName] = useState(group?.name ?? '');
  const [memberIds, setMemberIds] = useState(
    () => group?.members.map((member) => member._id) ?? [userId]
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!name.trim()) return setError('Enter a group name.');

    setBusy(true);
    setError('');
    try {
      const body = { name: name.trim(), memberIds };
      if (group) await api.patch(`/groups/${group._id}`, body);
      else await api.post('/groups', body);
      onSaved(group ? 'Group updated.' : 'Group created.');
    } catch (failure) {
      setError(getErrorMessage(failure));
      setBusy(false);
    }
  }

  const toggle = (id) =>
    setMemberIds(
      memberIds.includes(id) ? memberIds.filter((item) => item !== id) : [...memberIds, id]
    );

  return (
    <form noValidate onSubmit={submit} className="card space-y-3 p-4">
      <label className="block text-sm font-semibold">
        Group name
        <input
          className="field mt-1 font-normal"
          maxLength={60}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <fieldset>
        <legend className="text-sm font-semibold">Demo members</legend>
        {users.map((user) => (
          <label key={user._id} className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-5 accent-action"
              checked={memberIds.includes(user._id)}
              // You are always in your own group.
              disabled={user._id === userId}
              onChange={() => toggle(user._id)}
            />
            {user.name}
          </label>
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? 'Saving…' : group ? 'Save group' : 'Create group'}
        </button>
        {onCancel && (
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default function SafetyGroup({ userId, groupId, onChange }) {
  const { data, error, reload } = useApi(
    (signal) =>
      groupId
        ? api.get(`/groups/${groupId}`, { headers: asUser(userId), signal })
        : Promise.resolve(null),
    [groupId]
  );
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');

  function saved(text) {
    setEditing(false);
    setMessage(text);
    reload();
    onChange();
  }

  let content;
  if (!groupId) {
    content = (
      <>
        <p className="mb-3 text-sm text-muted">
          You are not in a group. Members of your group get your simulated SOS alerts.
        </p>
        <GroupForm userId={userId} onSaved={saved} />
      </>
    );
  } else if (error) {
    content = <ErrorMessage message={error} onRetry={reload} />;
  } else if (data?._id !== groupId) {
    content = <LoadingState label="Loading group…" />;
  } else if (editing) {
    content = (
      <GroupForm group={data} userId={userId} onSaved={saved} onCancel={() => setEditing(false)} />
    );
  } else {
    const owner = data.members.find((member) => member._id === data.createdBy);
    content = (
      <div className="card p-4">
        <h3 className="font-bold">{data.name}</h3>
        <ul className="mt-1 text-sm">
          {data.members.map((member) => (
            <li key={member._id}>
              {member.name}
              {member._id === data.createdBy && <span className="text-muted"> (creator)</span>}
            </li>
          ))}
        </ul>
        {data.createdBy === userId ? (
          <button
            type="button"
            className="btn-secondary mt-3"
            onClick={() => {
              setMessage('');
              setEditing(true);
            }}
          >
            Edit group
          </button>
        ) : (
          <p className="mt-3 text-sm text-muted">
            Only {owner?.name ?? 'the creator'} can change this group.
          </p>
        )}
      </div>
    );
  }

  return (
    <>
      <SuccessMessage message={message} />
      {content}
    </>
  );
}
