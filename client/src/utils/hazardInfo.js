// How hazard types, statuses and risk levels are shown on screen.
import {
  Dog,
  Waves,
  Construction,
  TriangleAlert,
  LightbulbOff,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  Clock,
  Scale,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Footprints,
  Bike,
} from 'lucide-react';
// Labels come from the same file the server uses.
import { HAZARD_TYPES } from '../../../server/config/hazards.js';

const ICONS = {
  stray_animals: Dog,
  flooding: Waves,
  construction: Construction,
  damaged_road: TriangleAlert,
  poor_lighting: LightbulbOff,
};

export const HAZARDS = Object.fromEntries(
  Object.entries(HAZARD_TYPES).map(([key, { label }]) => [key, { label, Icon: ICONS[key] }])
);

// Every status has a word and an icon, so colour is never the only signal.
export const STATUSES = {
  active: { label: 'Active', Icon: CircleAlert, classes: 'bg-red-50 text-red-800' },
  disputed: { label: 'Disputed', Icon: Scale, classes: 'bg-amber-50 text-amber-900' },
  unverified: { label: 'Unverified', Icon: CircleHelp, classes: 'bg-blue-50 text-blue-800' },
  outdated: { label: 'Outdated', Icon: Clock, classes: 'bg-gray-100 text-gray-700' },
  resolved: { label: 'Resolved', Icon: CircleCheck, classes: 'bg-green-50 text-green-800' },
};

export const RISKS = {
  high: { label: 'High Reported Risk', Icon: ShieldAlert, classes: 'bg-red-50 text-red-800' },
  low: { label: 'Low Reported Risk', Icon: ShieldCheck, classes: 'bg-green-50 text-green-800' },
  unknown: { label: 'Unknown Risk', Icon: ShieldQuestion, classes: 'bg-gray-100 text-gray-700' },
};

export const CHECK_LABELS = { still_there: 'Still there', cleared: 'Cleared' };

export const ACTIVITIES = {
  running: { label: 'Running', Icon: Footprints },
  cycling: { label: 'Cycling', Icon: Bike },
};
