// Pick which fictional user you are. Demo only, not a login.
import { useDemoUser } from '../../context/DemoUserContext.jsx';

export default function DemoUserSwitcher() {
  const { users, currentUser, selectUser, error, reload } = useDemoUser();

  if (error) {
    return (
      <button type="button" className="btn-secondary" onClick={reload}>
        Retry loading users
      </button>
    );
  }
  if (!currentUser) return <span className="text-sm text-muted">Loading users…</span>;

  return (
    <label className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="hidden size-9 items-center justify-center rounded-full bg-ink text-xs font-bold text-white sm:flex"
      >
        {currentUser.avatar}
      </span>
      <span className="sr-only">Demo user</span>
      <select
        className="field w-auto"
        value={currentUser._id}
        onChange={(event) => selectUser(event.target.value)}
      >
        {users.map((user) => (
          <option key={user._id} value={user._id}>
            {user.name}
          </option>
        ))}
      </select>
    </label>
  );
}
