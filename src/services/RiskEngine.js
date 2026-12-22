// Owner: Sahil (FR5, NFR4, NFR6)
// Each signal is its own method that returns true/false. Weights come from config/risk.js.
const riskConfig = require('../config/risk');

class RiskEngine {
  constructor(config = riskConfig) {
    this.config = config;
  }

  /**
   * @param {object} ctx  { user, ip, country, deviceId, passwordBreached }
   * @returns {Promise<{score:number, signals:string[], decision:'allow'|'challenge'|'block', ms:number}>}
   */
  async evaluate(ctx) {
    const start = process.hrtime.bigint();
    const checks = {
      newDevice: () => this.newDevice(ctx),
      newCountry: () => this.newCountry(ctx),
      recentFailures: () => this.recentFailures(ctx),
      breachedPassword: () => this.breachedPassword(ctx),
    };

    const signals = [];
    let score = 0;
    for (const [name, check] of Object.entries(checks)) {
      if (await check()) {
        signals.push(name);
        score += this.config.weights[name] || 0;
      }
    }
    score = Math.min(score, 100);

    let decision = this.decide(score);
    // FR8: after "Not me", never allow without a code.
    if (ctx.user && ctx.user.mustResetPassword && decision === 'allow') decision = 'challenge';

    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    return { score, signals, decision, ms };
  }

  decide(score) {
    const { challenge, block } = this.config.thresholds;
    if (score >= block) return 'block';
    if (score >= challenge) return 'challenge';
    return 'allow';
  }

  // ---- signals (TODO Sahil) ----
  async newDevice(ctx) { // eslint-disable-line no-unused-vars
    // TODO: true if no valid signed device cookie, or deviceId not in devices for this user
    return false;
  }

  async newCountry(ctx) { // eslint-disable-line no-unused-vars
    // TODO: true if ctx.country is known and not in ctx.user.knownCountries
    return false;
  }

  async recentFailures(ctx) { // eslint-disable-line no-unused-vars
    // TODO: count LoginEvent {userId, decision:'fail'} in last config.recentFailures.windowMin minutes
    return false;
  }

  async breachedPassword(ctx) {
    return ctx.passwordBreached === true;
  }
}

module.exports = RiskEngine;
