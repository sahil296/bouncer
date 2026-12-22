const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },          // FR1: bcrypt hash only
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    totpSecret: { type: String, default: null },             // NFR2: encrypted (utils/crypto)
    totpEnabled: { type: Boolean, default: false },
    lastTotpStep: { type: Number, default: 0 },              // FR6: blocks code replay
    recoveryCodes: { type: [String], default: [] },          // bcrypt hashes, single use
    knownCountries: { type: [String], default: [] },         // risk signal: new country
    mustResetPassword: { type: Boolean, default: false },    // FR8 / breached password
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
