// Demo: runs the real RiskEngine against a real MongoDB, one login at a time.
// Uses its own "bouncer_demo" database and deletes it at the end.
const mongoose = require('mongoose');
const env = require('../src/config/env');
const User = require('../src/models/User');
const Device = require('../src/models/Device');
const LoginEvent = require('../src/models/LoginEvent');
const RiskEngine = require('../src/services/RiskEngine');

const results = [];

async function login(title, ctx, expected) {
  const r = await new RiskEngine().evaluate(ctx);
  const ok = r.score === expected.score && r.decision === expected.decision;
  results.push(ok);
  console.log(`\n${results.length}. ${title}`);
  console.log(`   signals : ${r.signals.join(', ') || 'none'}`);
  console.log(`   score   : ${r.score}  ->  ${r.decision.toUpperCase()}   (${r.ms.toFixed(1)} ms)`);
  console.log(`   ${ok ? 'OK' : `WRONG, expected ${expected.score} ${expected.decision}`}`);
}

async function main() {
  await mongoose.connect(env.mongoUri, { dbName: 'bouncer_demo', serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.dropDatabase();

  // Sam normally logs in from Australia on one laptop.
  const user = await User.create({ email: 'sam@demo.local', passwordHash: 'x', knownCountries: ['AU'] });
  await Device.create({ userId: user._id, deviceId: 'sams-laptop' });
  const usual = { user, country: 'AU', deviceId: 'sams-laptop', passwordBreached: false };
  const fail = (minutesAgo) => LoginEvent.create({
    email: user.email, decision: 'fail', createdAt: new Date(Date.now() - minutesAgo * 60000),
  });

  await login('Usual laptop, usual country', usual, { score: 0, decision: 'allow' });
  await login('New laptop, usual country', { ...usual, deviceId: null }, { score: 30, decision: 'challenge' });
  await login('Usual laptop, now in India', { ...usual, country: 'IN' }, { score: 30, decision: 'challenge' });
  await login('New laptop in India', { ...usual, deviceId: null, country: 'IN' }, { score: 60, decision: 'challenge' });

  for (let i = 0; i < 3; i += 1) await fail(20);
  await login('Usual login, 3 wrong passwords 20 min ago (too old)', usual, { score: 0, decision: 'allow' });

  for (let i = 0; i < 3; i += 1) await fail(1);
  await login('Usual login, 3 wrong passwords 1 min ago', usual, { score: 20, decision: 'allow' });
  await login('Attacker: new device, India, after 3 wrong passwords',
    { ...usual, deviceId: null, country: 'IN' }, { score: 80, decision: 'block' });

  console.log(`\n${results.filter(Boolean).length} of ${results.length} correct`);
  if (results.includes(false)) process.exitCode = 1;
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(async () => {
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
