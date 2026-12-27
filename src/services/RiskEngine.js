// Owner: Sahil (FR5, NFR4, NFR6)
// Each signal is its own method that returns true/false. Weights come from config/risk.js.
const riskConfig = require('../config/risk');
const Device = require('../models/Device');
const LoginEvent = require('../models/LoginEvent');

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

  // ---- signals ----
  // True unless the signed cookie's device ID is already linked to THIS user.
  async newDevice({ user, deviceId }) {
    if (!deviceId) return true;
    return !(await Device.exists({ userId: user._id, deviceId }));
  }

  // An unknown country (localhost, private IP, missing geo file) never adds points.
  async newCountry({ user, country }) {
    if (!country) return false;
    return !(user.knownCountries || []).includes(country);
  }

  // Matches on email, because a failed login may be logged without a userId.
  async recentFailures({ user }) {
    const { count, windowMin } = this.config.recentFailures;
    const since = new Date(Date.now() - windowMin * 60 * 1000);
    const failures = await LoginEvent.countDocuments({
      email: user.email,
      decision: 'fail',
      createdAt: { $gte: since },
    });
    return failures >= count;
  }

  async breachedPassword(ctx) {
    return ctx.passwordBreached === true;
  }
}

module.exports = RiskEngine;
