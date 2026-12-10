// The five hazard categories. validityHours is how long a report stays current.
// These are prototype assumptions, not safety standards.
export const HAZARD_TYPES = {
  stray_animals: { label: 'Stray or aggressive animals', validityHours: 12 },
  flooding: { label: 'Flooding or waterlogging', validityHours: 24 },
  construction: { label: 'Road construction', validityHours: 7 * 24 },
  damaged_road: { label: 'Damaged road', validityHours: 14 * 24 },
  poor_lighting: { label: 'Poor lighting', validityHours: 30 * 24 },
};

export const DESCRIPTION_MAX_LENGTH = 300;

// A hazard belongs to a route when it is this close to any part of the line.
export const PROXIMITY_METRES = 50;

// How long a "no problems seen" route check counts as recent.
export const ROUTE_CHECK_HOURS = 24;
