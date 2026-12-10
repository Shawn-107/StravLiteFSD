// Plain functions that check incoming data.
import { HAZARD_TYPES, DESCRIPTION_MAX_LENGTH } from '../config/hazards.js';

export function isObjectId(value) {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

// GeoJSON order is [longitude, latitude].
export function isValidCoordinates(value) {
  if (!Array.isArray(value) || value.length !== 2) return false;
  const [longitude, latitude] = value;
  return (
    Number.isFinite(longitude) &&
    Number.isFinite(latitude) &&
    Math.abs(longitude) <= 180 &&
    Math.abs(latitude) <= 90
  );
}

// Returns the fields that may be saved, plus an error message for each bad field.
// A new report needs every required field; an edit checks only what was sent.
export function validateReport(body, { isNew }) {
  const values = {};
  const fields = {};
  const { hazardType, location, description, personallyObserved } = body;

  if (isNew || hazardType !== undefined) {
    if (Object.hasOwn(HAZARD_TYPES, hazardType)) values.hazardType = hazardType;
    else fields.hazardType = 'Choose a hazard category';
  }

  if (isNew || location !== undefined) {
    if (location?.type === 'Point' && isValidCoordinates(location.coordinates)) {
      values.location = { type: 'Point', coordinates: location.coordinates };
    } else {
      fields.location = 'Choose a valid location (longitude, latitude)';
    }
  }

  if (description !== undefined) {
    if (typeof description === 'string' && description.trim().length <= DESCRIPTION_MAX_LENGTH) {
      values.description = description.trim();
    } else {
      fields.description = `Description must be ${DESCRIPTION_MAX_LENGTH} characters or fewer`;
    }
  }

  if (isNew && personallyObserved !== true) {
    fields.personallyObserved = 'Confirm that you saw this hazard yourself';
  }

  return { values, fields };
}

const PHONE = /^\+?[\d\s-]{7,20}$/;
const EMAIL = /^\S+@\S+\.\S+$/;

// Checks a whole emergency contact. The browser uses this too.
export function validateContact(contact) {
  const values = {};
  const fields = {};
  // Trimmed text, '' when missing, null when it is not text at all.
  const text = (name) => {
    const value = contact[name] ?? '';
    return typeof value === 'string' ? value.trim() : null;
  };

  for (const [name, label, max] of [['name', 'a name', 60], ['relationship', 'a relationship', 40]]) {
    const value = text(name);
    if (value && value.length <= max) values[name] = value;
    else fields[name] = `Enter ${label} of up to ${max} characters`;
  }

  values.phone = text('phone');
  values.email = text('email');
  if (values.phone === null || (values.phone && !PHONE.test(values.phone))) {
    fields.phone = 'Enter a valid phone number';
  }
  if (values.email === null || (values.email && !EMAIL.test(values.email))) {
    fields.email = 'Enter a valid email';
  }
  if (!values.phone && !values.email && !fields.phone && !fields.email) {
    fields.phone = 'Add a phone number or an email';
  }

  return { values, fields };
}
