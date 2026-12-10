import mongoose from 'mongoose';

// An in-app notification. Nothing is ever sent outside the application.
const alertSchema = new mongoose.Schema(
  {
    recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['hazard', 'emergency'], required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    routeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Route' }],
    reportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Report',
      required() {
        return this.type === 'hazard';
      },
    },
    incidentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required() {
        return this.type === 'emergency';
      },
    },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// The database itself blocks duplicate alerts for the same person.
alertSchema.index(
  { recipientId: 1, reportId: 1 },
  { unique: true, partialFilterExpression: { type: 'hazard' } }
);
alertSchema.index(
  { recipientId: 1, incidentId: 1 },
  { unique: true, partialFilterExpression: { type: 'emergency' } }
);

export default mongoose.model('Alert', alertSchema);
