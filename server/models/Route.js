import mongoose from 'mongoose';
import { lineStringSchema } from './geometry.js';

// Risk is never stored here. It is calculated from reports and checks.
const routeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    activityType: { type: String, enum: ['running', 'cycling'], required: true },
    distanceKm: { type: Number, required: true, min: 0 },
    description: { type: String, default: '' },
    geometry: { type: lineStringSchema, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Route', routeSchema);
