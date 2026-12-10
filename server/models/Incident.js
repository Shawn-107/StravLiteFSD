import mongoose from 'mongoose';
import { pointSchema } from './geometry.js';

// A copy of a contact as it was when the simulated SOS was recorded.
const recipientSchema = new mongoose.Schema(
  { name: String, relationship: String, phone: String, email: String },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route' },
    location: { type: pointSchema, required: true },
    status: { type: String, enum: ['pending', 'cancelled', 'sos_sent'], default: 'pending' },
    triggeredAt: { type: Date, default: Date.now },
    countdownEndsAt: { type: Date, required: true },
    cancelledAt: Date,
    simulatedSentAt: Date,
    contactRecipients: [recipientSchema],
    groupRecipientIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    // Every incident is a simulation. This cannot be switched off.
    isSimulated: { type: Boolean, default: true, set: () => true },
  },
  { timestamps: true }
);

export default mongoose.model('Incident', incidentSchema);
