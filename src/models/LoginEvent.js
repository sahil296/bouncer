const mongoose = require('mongoose');

const loginEventSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  email: { type: String, lowercase: true, trim: true, index: true },
  ip: { type: String, index: true },
  country: { type: String, default: null },
  userAgent: { type: String, default: '' },
  signals: { type: [String], default: [] },
  score: { type: Number, default: 0 },
  decision: { type: String, enum: ['allow', 'challenge', 'block', 'fail', 'totp_fail'], index: true },
  createdAt: { type: Date, default: Date.now },
});

// NFR2: login events are deleted after 90 days.
loginEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

module.exports = mongoose.model('LoginEvent', loginEventSchema);
