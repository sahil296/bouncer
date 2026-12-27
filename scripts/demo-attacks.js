// Demo: attacks the RiskEngine and the device cookie using a real MongoDB.
// Uses its own "bouncer_demo" database and deletes it at the end.
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const env = require('../src/config/env');
const User = require('../src/models/User');
const Device = require('../src/models/Device');
const LoginEvent = require('../src/models/LoginEvent');
const RiskEngine = require('../src/services/RiskEngine');
const { sign, readDeviceId } = require('../src/services/DeviceService');
const { getClientIp } = require('../src/utils/ip');

let passed = 0;
let total = 0;

function report(title, ok, detail) {
  total += 1;
  if (ok) passed += 1;
  console.log(`${ok ? 'DEFENDED' : 'FAILED  '}  ${title}\n            ${detail}`);
}

// Reads the cookie the way Express does, including cookie-parser's "j:" JSON cookies.
function deviceFromCookie(raw) {
  return readDeviceId({ cookies: cookieParser.JSONCookies({ 'bouncer.did': raw }) });
}

async function attack(title, expected, buildCtx) {
  try {
    const r = await new RiskEngine().evaluate(await buildCtx());
    report(title, r.score === expected.score && r.decision === expected.decision,
      `score ${r.score} -> ${r.decision.toUpperCase()} [${r.signals.join(', ') || 'none'}]`);
  } catch (err) {
    report(title, false, `CRASHED: ${err.message}`);
  }
}

async function main() {
  await mongoose.connect(env.mongoUri, { dbName: 'bouncer_demo', serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.dropDatabase();

  const sam = await User.create({ email: 'sam@demo.local', passwordHash: 'x', knownCountries: ['AU'] });
  const eve = await User.create({ email: 'eve@demo.local', passwordHash: 'x', knownCountries: ['AU'] });
  await Device.create({ userId: sam._id, deviceId: 'sams-laptop' });
  await Device.create({ userId: eve._id, deviceId: 'eves-laptop' });

  const samCookie = sign('sams-laptop');
  const base = { user: sam, country: 'AU', passwordBreached: false };
  const withCookie = (raw) => () => ({ ...base, deviceId: deviceFromCookie(raw) });
  const fails = async (email, n) => {
    await LoginEvent.deleteMany({});
    for (let i = 0; i < n; i += 1) await LoginEvent.create({ email, ip: `203.0.113.${i + 1}`, decision: 'fail' });
  };
  const newDevice = { score: 30, decision: 'challenge' };

  console.log('\n--- A. Eve has Sam\'s password and fakes the device cookie ---');
  await attack('No signature', newDevice, withCookie('sams-laptop'));
  await attack('Made-up signature', newDevice, withCookie('sams-laptop.AAAAAAAA'));
  await attack('Eve\'s own signature moved onto Sam\'s device ID', newDevice,
    withCookie(`sams-laptop.${sign('eves-laptop').split('.')[1]}`));
  await attack('Eve\'s own valid cookie used on Sam\'s account', newDevice, withCookie(sign('eves-laptop')));
  await attack('Database query hidden in the cookie: {"$ne":null}', newDevice, withCookie('j:{"$ne":null}'));
  await attack('List instead of text in the cookie', newDevice, withCookie('j:["."]'));
  await attack('100,000 character cookie', newDevice, withCookie(`${'A'.repeat(100000)}.x`));

  console.log('\n--- B. Eve guesses passwords, then finds the right one ---');
  const guessed = { score: 80, decision: 'block' };
  const eveAbroad = () => ({ ...base, deviceId: null, country: 'IN' });
  await fails('sam@demo.local', 5);
  await attack('5 guesses, each from a different IP', guessed, eveAbroad);
  await fails('SAM@Demo.Local', 5);
  await attack('Hides guesses with capital letters in the email', guessed, eveAbroad);
  await fails('  sam@demo.local ', 5);
  await attack('Hides guesses with spaces around the email', guessed, eveAbroad);
  await fails('eve@demo.local', 5);
  await attack('Failures on another account do not count against Sam', { score: 0, decision: 'allow' }, withCookie(samCookie));
  await fails('sam@demo.local', 200);
  await attack('200 bad guesses cannot lock the real Sam out', { score: 20, decision: 'allow' }, withCookie(samCookie));

  console.log('\n--- C. Combined and network tricks ---');
  await fails('sam@demo.local', 0);
  await attack('Leaked password, new device, new country', { score: 85, decision: 'block' },
    () => ({ ...base, deviceId: null, country: 'IN', passwordBreached: true }));
  await attack('VPN into Sam\'s country, new device', newDevice, () => ({ ...base, deviceId: null }));
  const wasProd = env.isProd;
  env.isProd = true;
  const ip = getClientIp({ ip: '198.51.100.7', get: () => '1.128.0.1' });
  env.isProd = wasProd;
  report('Fake X-Test-IP header in production', ip === '198.51.100.7', `IP used: ${ip}`);

  console.log(`\n${passed} of ${total} attacks handled correctly`);

  console.log('\n--- D. Known limits (not counted above) ---');
  await fails('sam@demo.local', 2);
  const slow = await new RiskEngine().evaluate({ ...base, deviceId: null, country: 'IN' });
  console.log(`Only 2 guesses per 15 min: score ${slow.score} -> ${slow.decision.toUpperCase()}, not BLOCK`);
  await fails('sam@demo.local', 0);
  const stolen = await new RiskEngine().evaluate({ ...base, deviceId: deviceFromCookie(samCookie) });
  console.log(`Malware steals password AND cookie, VPN to AU: score ${stolen.score} -> ${stolen.decision.toUpperCase()}`);

  if (passed !== total) process.exitCode = 1;
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(async () => {
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
