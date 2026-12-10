import mongoose from 'mongoose';
import { pointSchema } from './geometry.js';
import { HAZARD_TYPES, DESCRIPTION_MAX_LENGTH } from '../config/hazards.js';

// The status (Active, Resolved and so on) is not stored. It is worked out
// from the checks and validityStartedAt whenever it is needed.
const reportSchema = new mongoose.Schema(
  {
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    hazardType: { type: String, enum: Object.keys(HAZARD_TYPES), required: true },
    description: { type: String, default: '', trim: true, maxlength: DESCRIPTION_MAX_LENGTH },
    location: { type: pointSchema, required: true },
    validityStartedAt: { type: Date, default: Date.now },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Report', reportSchema);
