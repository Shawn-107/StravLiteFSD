import { Link } from 'react-router';
import { Bell } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext.jsx';

export default function NotificationBell() {
  const { unreadCount } = useNotifications();

  return (
    <Link
      to="/profile#notifications"
      aria-label={`Notifications, ${unreadCount} unread`}
      className="relative flex size-11 items-center justify-center rounded-full hover:bg-page"
    >
      <Bell className="size-5" aria-hidden="true" />
      {unreadCount > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-action px-1 text-[11px] font-bold text-white"
        >
          {unreadCount}
        </span>
      )}
    </Link>
  );
}
