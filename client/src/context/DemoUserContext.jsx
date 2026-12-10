// The selected demo user, shared with every page.
import { createContext, useContext, useEffect, useState } from 'react';
import api, { USER_KEY } from '../api.js';
import useApi from '../hooks/useApi.js';

const DemoUserContext = createContext(null);

export function DemoUserProvider({ children }) {
  const { data, error, reload } = useApi((signal) => api.get('/users', { signal }), []);
  const [selectedId, setSelectedId] = useState(() => localStorage.getItem(USER_KEY));

  const users = data ?? [];
  const currentUser = users.find((user) => user._id === selectedId) ?? users[0] ?? null;

  useEffect(() => {
    if (currentUser) localStorage.setItem(USER_KEY, currentUser._id);
  }, [currentUser]);

  function selectUser(id) {
    localStorage.setItem(USER_KEY, id); // read by the API client straight away
    setSelectedId(id);
  }

  return (
    <DemoUserContext.Provider value={{ users, currentUser, selectUser, error, reload }}>
      {children}
    </DemoUserContext.Provider>
  );
}

export const useDemoUser = () => useContext(DemoUserContext);
