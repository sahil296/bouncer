const RiskEngine = require('../src/services/RiskEngine');

const config = {
  weights: { newDevice: 30, newCountry: 30, recentFailures: 20, breachedPassword: 25 },
  thresholds: { challenge: 30, block: 80 },
};

describe('RiskEngine.decide', () => {
  const engine = new RiskEngine(config);
  test('under 30 allows', () => expect(engine.decide(29)).toBe('allow'));
  test('30 asks for a code', () => expect(engine.decide(30)).toBe('challenge'));
  test('new device + new country (60) asks for a code', () => expect(engine.decide(60)).toBe('challenge'));
  test('80 blocks', () => expect(engine.decide(80)).toBe('block'));
});

describe('RiskEngine.evaluate', () => {
  test('breached password adds its weight', async () => {
    const engine = new RiskEngine(config);
    const r = await engine.evaluate({ user: {}, passwordBreached: true });
    expect(r.signals).toContain('breachedPassword');
    expect(r.score).toBe(25);
    expect(r.decision).toBe('allow');
  });

  test('mustResetPassword forces a code check (FR8)', async () => {
    const engine = new RiskEngine(config);
    const r = await engine.evaluate({ user: { mustResetPassword: true } });
    expect(r.decision).toBe('challenge');
  });
});
