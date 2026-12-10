// The selected user's profile: saved routes and emergency contacts.
import { createContext, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import api, { asUser } from '../api.js';
import useApi from '../hooks/useApi.js';
import { useDemoUser } from './DemoUserContext.jsx';
import { useTimeOfDay } from './TimeOfDayContext.jsx';

const ProfileContext = createContext(null);

export function ProfileProvider({ children }) {
  const users = useDemoUser();
  const userId = users.currentUser?._id;
  const { timeOfDay } = useTimeOfDay();
  const { pathname } = useLocation();

  // Loaded again on each page change, so counts stay current.
  const { data, error, reload } = useApi(
    (signal) =>
      userId
        ? api.get('/users/me', { params: { time: timeOfDay }, headers: asUser(userId), signal })
        : Promise.resolve(null),
    [userId, timeOfDay, pathname]
  );
  // Never show the previous user's details while switching.
  const profile = data?._id === userId ? data : null;

  const [savedIds, setSavedIds] = useState([]);
  useEffect(() => {
    setSavedIds(profile?.savedRoutes.map((route) => route._id) ?? []);
  }, [profile]);

  async function toggleSaved(routeId) {
    const path = `/users/me/saved-routes/${routeId}`;
    const result = savedIds.includes(routeId) ? await api.delete(path) : await api.put(path);
    setSavedIds(result.savedRouteIds);
    reload();
  }

  return (
    <ProfileContext.Provider
      value={{
        profile,
        // Without the user list there is no profile either, so report that.
        error: users.error ?? error,
        reload: users.error ? users.reload : reload,
        savedIds,
        toggleSaved,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export const useProfile = () => useContext(ProfileContext);
