import mongoose from 'mongoose';

// One observation by one user. "still_there" and "cleared" are about a report;
// "no_problems" is about a whole route.
const checkSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Report', index: true },
    routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', index: true },
    checkType: { type: String, enum: ['still_there', 'cleared', 'no_problems'], required: true },
    // Set when the report's type or location changes. Kept as history only.
    invalidated: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

checkSchema.pre('validate', function () {
  const isRouteCheck = this.checkType === 'no_problems';
  const hasCorrectTarget = isRouteCheck
    ? this.routeId && !this.reportId
    : this.reportId && !this.routeId;

  if (!hasCorrectTarget) {
    this.invalidate('checkType', 'This check type does not match what it is attached to');
  }
});

export default mongoose.model('Check', checkSchema);
