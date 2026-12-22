// Creates (or resets) the admin account from ADMIN_EMAIL / ADMIN_PASSWORD in .env
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const env = require('../src/config/env');
const User = require('../src/models/User');

(async () => {
  await mongoose.connect(env.mongoUri);
  const email = (process.env.ADMIN_EMAIL || 'admin@bouncer.local').toLowerCase();
  const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'ChangeThisAdminPass!42', 12);
  await User.updateOne({ email }, { $set: { email, passwordHash, role: 'admin' } }, { upsert: true });
  console.log(`[seed] admin ready: ${email}`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
