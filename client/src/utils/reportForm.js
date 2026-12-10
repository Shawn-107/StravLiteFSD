// Form checks for "Report a Danger". The server checks everything again.
import { DESCRIPTION_MAX_LENGTH } from '../../../server/config/hazards.js';

// The order the fields appear on screen.
const FIELD_ORDER = ['location', 'latitude', 'longitude', 'hazardType', 'description', 'observed'];

export function parseCoordinate(text, limit) {
  const number = Number(text);
  return text.trim() !== '' && Number.isFinite(number) && Math.abs(number) <= limit
    ? number
    : null;
}

export function validateReportForm({ latitude, longitude, hazardType, description, observed }) {
  const errors = {};

  // No location at all gets one message, not one for each box.
  if (!latitude.trim() && !longitude.trim()) {
    errors.location = 'Drop a pin on the map to set the location.';
  } else {
    if (parseCoordinate(latitude, 90) === null) {
      errors.latitude = 'Enter a latitude between -90 and 90.';
    }
    if (parseCoordinate(longitude, 180) === null) {
      errors.longitude = 'Enter a longitude between -180 and 180.';
    }
  }
  if (!hazardType) errors.hazardType = 'Choose a hazard category.';
  if (description.trim().length > DESCRIPTION_MAX_LENGTH) {
    errors.description = `Shorten this to ${DESCRIPTION_MAX_LENGTH} characters or fewer.`;
  }
  if (!observed) errors.observed = 'Confirm that you saw this hazard yourself.';

  return errors;
}

export function firstInvalidField(errors) {
  return FIELD_ORDER.find((field) => errors[field]);
}

export function toReportBody({ latitude, longitude, hazardType, description, observed }) {
  return {
    hazardType,
    description: description.trim(),
    location: { type: 'Point', coordinates: [Number(longitude), Number(latitude)] },
    personallyObserved: observed,
  };
}
