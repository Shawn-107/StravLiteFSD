// Small helpers for showing times and building filter requests.

export function timeAgo(date, now = new Date()) {
  const minutes = Math.floor((now - new Date(date)) / 60000);
  if (minutes < 1) return 'just now';

  const [amount, unit] =
    minutes < 60
      ? [minutes, 'minute']
      : minutes < 60 * 24
        ? [Math.floor(minutes / 60), 'hour']
        : [Math.floor(minutes / (60 * 24)), 'day'];

  return `${amount} ${unit}${amount === 1 ? '' : 's'} ago`;
}

export function defaultTimeOfDay(date = new Date()) {
  const hour = date.getHours();
  return hour >= 6 && hour < 18 ? 'day' : 'night';
}

export const DISTANCE_OPTIONS = {
  short: { label: 'Up to 3 km', params: { maxKm: 3 } },
  medium: { label: '3 to 5 km', params: { minKm: 3, maxKm: 5 } },
  long: { label: '5 km or more', params: { minKm: 5 } },
};

// The query string values for GET /api/routes.
export function routeQuery({ search = '', activity, distance, risk, sort }, timeOfDay) {
  return {
    time: timeOfDay,
    ...(search.trim() && { search: search.trim() }),
    ...(activity && { activity }),
    ...DISTANCE_OPTIONS[distance]?.params,
    ...(risk && { risk }),
    ...(sort && { sort }),
  };
}
