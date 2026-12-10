// Day or Night, shared by Home and Route Details (and later Compare).
import { createContext, useContext, useState } from 'react';
import { defaultTimeOfDay } from '../utils/format.js';

const KEY = 'stravlite.timeOfDay';
const TimeOfDayContext = createContext(null);

export function TimeOfDayProvider({ children }) {
  // The device clock decides until the user picks one themselves.
  const [timeOfDay, setValue] = useState(
    () => sessionStorage.getItem(KEY) || defaultTimeOfDay()
  );

  function setTimeOfDay(value) {
    sessionStorage.setItem(KEY, value);
    setValue(value);
  }

  return (
    <TimeOfDayContext.Provider value={{ timeOfDay, setTimeOfDay }}>
      {children}
    </TimeOfDayContext.Provider>
  );
}

export const useTimeOfDay = () => useContext(TimeOfDayContext);
