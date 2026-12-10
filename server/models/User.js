import mongoose from 'mongoose';

// Emergency contacts are stored inside their user's document.
const contactSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  relationship: { type: String, required: true, trim: true, maxlength: 40 },
  phone: { type: String, trim: true, match: [/^\+?[\d\s-]{7,20}$/, 'Enter a valid phone number'] },
  email: { type: String, trim: true, match: [/^\S+@\S+\.\S+$/, 'Enter a valid email'] },
});

contactSchema.pre('validate', function () {
  if (!this.phone && !this.email) {
    this.invalidate('phone', 'Add a phone number or an email');
  }
});

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    avatar: { type: String, required: true }, // initials shown in the circle
    preferredActivity: { type: String, enum: ['running', 'cycling'], required: true },
    savedRoutes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Route' }],
    emergencyContacts: [contactSchema],
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
