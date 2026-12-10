// The routes picked for comparison, kept while moving between pages.
import { createContext, useContext, useState } from 'react';
import { toggleSelection, addSelection, setSlot } from '../utils/compareSelection.js';

const KEY = 'stravlite.compare';
const CompareContext = createContext(null);

export function CompareProvider({ children }) {
  const [ids, setIds] = useState(() => JSON.parse(sessionStorage.getItem(KEY) ?? '[]'));

  function update(next) {
    sessionStorage.setItem(KEY, JSON.stringify(next));
    setIds(next);
  }

  const value = {
    ids,
    selected: ids.filter(Boolean),
    toggle: (id) => update(toggleSelection(ids, id)),
    add: (id) => update(addSelection(ids, id)),
    choose: (index, id) => update(setSlot(ids, index, id)),
    clear: () => update([]),
  };

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export const useCompare = () => useContext(CompareContext);
