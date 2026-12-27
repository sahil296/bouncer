jest.mock('../src/models/Device', () => ({ exists: jest.fn() }));
jest.mock('../src/models/LoginEvent', () => ({ countDocuments: jest.fn() }));

const Device = require('../src/models/Device');
const LoginEvent = require('../src/models/LoginEvent');
const RiskEngine = require('../src/services/RiskEngine');

const config = {
  weights: { newDevice: 30, newCountry: 30, recentFailures: 20, breachedPassword: 25 },
  thresholds: { challenge: 30, block: 80 },
  recentFailures: { count: 3, windowMin: 15 },
};

const engine = new RiskEngine(config);
const user = { _id: 'u1', email: 'a@b.com', knownCountries: ['AU'] };
// A normal login: known device, known country, no failures, clean password.
const normal = { user, ip: '1.128.0.1', country: 'AU', deviceId: 'd1', passwordBreached: false };

beforeEach(() => {
  jest.resetAllMocks();
  Device.exists.mockResolvedValue({ _id: 'x' });
  LoginEvent.countDocuments.mockResolvedValue(0);
});

describe('RiskEngine.decide', () => {
  test('under 30 allows', () => expect(engine.decide(29)).toBe('allow'));
  test('30 asks for a code', () => expect(engine.decide(30)).toBe('challenge'));
  test('79 still asks for a code', () => expect(engine.decide(79)).toBe('challenge'));
  test('80 blocks', () => expect(engine.decide(80)).toBe('block'));
});

describe('newDevice', () => {
  test('no valid cookie is a new device, without a DB call', async () => {
    expect(await engine.newDevice({ user, deviceId: null })).toBe(true);
    expect(Device.exists).not.toHaveBeenCalled();
  });

  test('device linked to this user is known', async () => {
    expect(await engine.newDevice(normal)).toBe(false);
    expect(Device.exists).toHaveBeenCalledWith({ userId: 'u1', deviceId: 'd1' });
  });

  test('valid cookie not linked to this user is a new device', async () => {
    Device.exists.mockResolvedValue(null);
    expect(await engine.newDevice(normal)).toBe(true);
  });
});

describe('newCountry', () => {
  test('known country', async () => expect(await engine.newCountry(normal)).toBe(false));
  test('unseen country', async () => expect(await engine.newCountry({ user, country: 'IN' })).toBe(true));
  test('country lookup failed', async () => expect(await engine.newCountry({ user, country: null })).toBe(false));
});

describe('recentFailures', () => {
  test('2 failures is below the limit', async () => {
    LoginEvent.countDocuments.mockResolvedValue(2);
    expect(await engine.recentFailures(normal)).toBe(false);
  });

  test('3 failures triggers the signal', async () => {
    LoginEvent.countDocuments.mockResolvedValue(3);
    expect(await engine.recentFailures(normal)).toBe(true);
  });

  test('counts only failed logins for this email in the last 15 minutes', async () => {
    const before = Date.now();
    await engine.recentFailures(normal);
    const query = LoginEvent.countDocuments.mock.calls[0][0];
    expect(query.email).toBe('a@b.com');
    expect(query.decision).toBe('fail');
    const age = before - query.createdAt.$gte.getTime();
    expect(Math.abs(age - 15 * 60 * 1000)).toBeLessThan(1000);
  });
});

describe('RiskEngine.evaluate', () => {
  test('normal login scores 0 and is allowed', async () => {
    const r = await engine.evaluate(normal);
    expect(r).toMatchObject({ score: 0, signals: [], decision: 'allow' });
  });

  test('breached password alone adds 25 and is allowed', async () => {
    const r = await engine.evaluate({ ...normal, passwordBreached: true });
    expect(r).toMatchObject({ score: 25, signals: ['breachedPassword'], decision: 'allow' });
  });

  test('new device + new country (60) asks for a code', async () => {
    const r = await engine.evaluate({ ...normal, deviceId: null, country: 'IN' });
    expect(r).toMatchObject({ score: 60, signals: ['newDevice', 'newCountry'], decision: 'challenge' });
  });

  test('new device + new country + failures (80) blocks', async () => {
    LoginEvent.countDocuments.mockResolvedValue(3);
    const r = await engine.evaluate({ ...normal, deviceId: null, country: 'IN' });
    expect(r).toMatchObject({ score: 80, decision: 'block' });
  });

  test('score is capped at 100', async () => {
    LoginEvent.countDocuments.mockResolvedValue(3);
    const r = await engine.evaluate({ ...normal, deviceId: null, country: 'IN', passwordBreached: true });
    expect(r.score).toBe(100);
  });

  test('mustResetPassword forces a code check (FR8)', async () => {
    const r = await engine.evaluate({ ...normal, user: { ...user, mustResetPassword: true } });
    expect(r.decision).toBe('challenge');
  });
});
