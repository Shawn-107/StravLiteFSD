// Reading values from the query string.
import HttpError from './HttpError.js';

// A value that must be one of a few words.
export function choice(query, name, allowed, fallback) {
  const value = query[name];
  if (value === undefined || value === '') return fallback;
  if (!allowed.includes(value)) throw new HttpError(400, `Invalid ${name}`);
  return value;
}

export const timeOfDay = (query) => choice(query, 'time', ['day', 'night'], 'day');
