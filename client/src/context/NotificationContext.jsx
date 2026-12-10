// The selected user's notifications, shared by the bell and the Profile page.
import { createContext, useContext } from 'react';
import { useLocation } from 'react-router';
import api, { asUser } from '../api.js';
import useApi from '../hooks/useApi.js';
import { useDemoUser } from './DemoUserContext.jsx';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const userId = useDemoUser().currentUser?._id;
  const { pathname } = useLocation();
  const { data, error, reload } = useApi(
    async (signal) =>
      userId
        ? { userId, alerts: await api.get('/alerts', { headers: asUser(userId), signal }) }
        : null,
    [userId, pathname]
  );

  // Only once loaded, and only for the user now selected.
  const alerts = data && data.userId === userId ? data.alerts : null;
  const unreadCount = alerts?.filter((alert) => !alert.isRead).length ?? 0;

  async function markRead(alert) {
    await api.patch(`/alerts/${alert._id}`, { isRead: true });
    reload();
  }

  async function remove(alert) {
    await api.delete(`/alerts/${alert._id}`);
    reload();
  }

  return (
    <NotificationContext.Provider value={{ alerts, unreadCount, error, reload, markRead, remove }}>
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);
