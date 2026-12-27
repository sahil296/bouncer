// Simulation: runs whole attack campaigns against the real RiskEngine and MongoDB,
// then reports how many accounts each one gets into. Also measures the cost to real users.
// Uses its own "bouncer_demo" database and deletes it at the end.
const crypto = require('crypto');
const mongoose = require('mongoose');
const env = require('../src/config/env');
const User = require('../src/models/User');
const Device = require('../src/models/Device');
const LoginEvent = require('../src/models/LoginEvent');
const RiskEngine = require('../src/services/RiskEngine');
const { sign, unsign } = require('../src/services/DeviceService');

const ACCOUNTS = Number(process.argv[2] || 200);
const COUNTRIES = ['AU', 'IN', 'US', 'GB', 'BR', 'VN', 'RU', 'NG', 'ID', 'DE'];
const engine = new RiskEngine();
const times = [];

const homeOf = (v) => v.user.knownCountries[0];
const abroad = (v) => COUNTRIES.filter((c) => c !== homeOf(v))[crypto.randomInt(COUNTRIES.length - 1)];
const randomIp = () => Array.from({ length: 4 }, () => crypto.randomInt(1, 255)).join('.');
const fails = (v, n, minutesAgo = 1) => LoginEvent.insertMany(Array.from({ length: n }, () => ({
  email: v.user.email, ip: randomIp(), decision: 'fail', createdAt: new Date(Date.now() - minutesAgo * 60000),
})));

// The login where the CORRECT password is used.
async function login(v, { country, device = null, leaked = false }) {
  const r = await engine.evaluate({ user: v.user, country, deviceId: device, passwordBreached: leaked });
  times.push(r.ms);
  return r.decision;
}

const attacks = [
  ['Credential stuffing, foreign botnet', (v) => login(v, { country: abroad(v), leaked: true })],
  ['Credential stuffing, proxies in victim\'s country', (v) => login(v, { country: homeOf(v), leaked: true })],
  ['Password spraying, 1 guess per account, local proxy', async (v) => {
    await fails(v, 1);
    return login(v, { country: homeOf(v) });
  }],
  ['Botnet brute force, 50 guesses from 50 IPs, abroad', async (v) => {
    await fails(v, 50);
    return login(v, { country: abroad(v) });
  }],
  ['Slow brute force, 2 guesses per 15 min, abroad', async (v) => {
    await Promise.all([fails(v, 2, 1), fails(v, 2, 16), fails(v, 2, 31), fails(v, 2, 46)]);
    return login(v, { country: abroad(v) });
  }],
  ['Parallel burst, 30 guesses at the same moment, abroad', async (v) => {
    const [decision] = await Promise.all([login(v, { country: abroad(v) }), fails(v, 30, 0)]);
    return decision;
  }],
  ['Infostealer: password + cookie, used from abroad', (v) => login(v, { country: abroad(v), device: unsign(v.cookie) })],
  ['Infostealer: password + cookie, proxy in victim\'s country', (v) => login(v, { country: homeOf(v), device: unsign(v.cookie) })],
  // The victim types the code into a fake site, which passes it straight on.
  ['Live phishing proxy that also steals the code', (v) => login(v, { country: homeOf(v) }), { hasCode: true }],
];

const realUsers = [
  ['Normal day', (v) => login(v, { country: homeOf(v), device: unsign(v.cookie) })],
  ['Mistyped password 3 times', async (v) => {
    await fails(v, 3);
    return login(v, { country: homeOf(v), device: unsign(v.cookie) });
  }],
  ['Bought a new phone', (v) => login(v, { country: homeOf(v) })],
  ['Travelling with usual laptop', (v) => login(v, { country: abroad(v), device: unsign(v.cookie) })],
  ['Travelling, new phone, mistyped 3 times', async (v) => {
    await fails(v, 3);
    return login(v, { country: abroad(v) });
  }],
];

async function run(scenario, victims) {
  await LoginEvent.deleteMany({});
  const count = { allow: 0, challenge: 0, block: 0 };
  for (let i = 0; i < victims.length; i += 25) {
    const decisions = await Promise.all(victims.slice(i, i + 25).map(scenario));
    decisions.forEach((d) => { count[d] += 1; });
  }
  return count;
}

const pct = (n) => `${Math.round((n / ACCOUNTS) * 100)}%`.padStart(6);

async function main() {
  if (!Number.isInteger(ACCOUNTS) || ACCOUNTS < 1) throw new Error('Usage: node scripts/attack-sim.js [accounts]');
  await mongoose.connect(env.mongoUri, { dbName: 'bouncer_demo', serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.dropDatabase();
  await Promise.all([User.init(), Device.init(), LoginEvent.init()]); // build the real indexes

  const users = await User.insertMany(Array.from({ length: ACCOUNTS }, (_, i) => ({
    email: `user${i}@demo.local`, passwordHash: 'x', knownCountries: [COUNTRIES[i % COUNTRIES.length]],
  })));
  const devices = await Device.insertMany(users.map((u) => ({ userId: u._id, deviceId: crypto.randomUUID() })));
  const victims = users.map((user, i) => ({ user, cookie: sign(devices[i].deviceId) }));

  console.log(`\n${ACCOUNTS} accounts per row. The attacker already has the correct password every time.\n`);
  console.log(`${'ATTACK'.padEnd(60)} ALLOW   CODE  BLOCK   GETS IN`);
  for (const [name, scenario, { hasCode = false } = {}] of attacks) {
    const c = await run(scenario, victims);
    const getsIn = c.allow + (hasCode ? c.challenge : 0);
    console.log(`${name.padEnd(59)}${pct(c.allow)} ${pct(c.challenge)} ${pct(c.block)}    ${pct(getsIn)}`);
  }

  console.log(`\n${'REAL USER'.padEnd(60)} ALLOW   CODE  BLOCK   LOCKED OUT`);
  for (const [name, scenario] of realUsers) {
    const c = await run(scenario, victims);
    console.log(`${name.padEnd(59)}${pct(c.allow)} ${pct(c.challenge)} ${pct(c.block)}    ${pct(c.block)}`);
  }

  times.sort((a, b) => a - b);
  const at = (p) => times[Math.floor((times.length - 1) * p)].toFixed(1);
  console.log(`\nSpeed over ${times.length} checks: median ${at(0.5)} ms, 95% under ${at(0.95)} ms, slowest ${at(1)} ms`);
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(async () => {
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
